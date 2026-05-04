import type { ContactInfo, StructuredAddress, CompanyResearch } from '../types';

/**
 * Formats a structured address for a vCard file (Version 3.0).
 * @param address - The structured address object.
 * @returns A formatted VCF address string (ADR property).
 */
const formatAddressForVcf = (address: StructuredAddress | null): string => {
  // VCF ADR format (v3.0): ADR;TYPE=WORK:post-office-box;extended-address;street;locality;region;postal-code;country
  if (!address || typeof address !== 'object') return '';
  const { street, city, state, zip, country } = address;
  
  // Only create the ADR line if there's meaningful data
  if ([street, city, state, zip, country].every(part => !part)) {
    return '';
  }
  
  return `ADR;TYPE=WORK:;;${street || ''};${city || ''};${state || ''};${zip || ''};${country || ''}`;
};

/**
 * Generates the content for a .vcf (vCard) file from contact information.
 * This function generates a vCard Version 3.0 file, which is a modern
 * standard supported by most devices, including Android and iOS.
 *
 * @param contact - The contact information extracted from the business card.
 * @param cardImageBase64 - A base64 encoded string of the original business card image, used as a fallback photo.
 * @param includeCardAsPhoto - Flag to determine if the full card image should be embedded if no portrait is found.
 * @param research - Optional company research details to include in the notes.
 * @returns A string containing the full content of the vCard file.
 */
export const generateVcfContent = (
  contact: ContactInfo, 
  cardImageBase64: string | null, 
  includeCardAsPhoto: boolean,
  research?: CompanyResearch | null
): string => {
  const parts: string[] = [];
  parts.push('BEGIN:VCARD');
  parts.push('VERSION:3.0'); // Use vCard 3.0

  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');

  // Name (N is for structured name, FN is for formatted name)
  parts.push(`N:${contact.lastName || ''};${contact.firstName || ''};;;`);
  parts.push(`FN:${fullName}`);

  // Organization and Title
  if (contact.company) parts.push(`ORG:${contact.company}`);
  if (contact.title) parts.push(`TITLE:${contact.title}`);

  // Photo: Use v3.0 syntax with ENCODING=b (for base64).
  if (contact.photo) {
    // A portrait was extracted, so we always use it.
    parts.push(`PHOTO;ENCODING=b;TYPE=PNG:${contact.photo}`);
  } else if (includeCardAsPhoto && cardImageBase64) {
    // No portrait, but user opted to include the full card scan.
    // Assuming JPEG as a common fallback format.
    parts.push(`PHOTO;ENCODING=b;TYPE=JPEG:${cardImageBase64}`);
  }

  const extensionNotes: string[] = [];

  // Phone numbers - formatted for v3.0
  contact.phone.forEach((p, index) => {
    if (p) {
        let phoneNumber = p;
        const extRegex = /(?:\s*(?:ext|x|extension)\.?\s*)(\d+)/i;
        const match = phoneNumber.match(extRegex);

        if (match) {
            const extension = match[1];
            const basePhoneNumber = phoneNumber.replace(extRegex, '').trim();
            extensionNotes.push(`Phone extension for ${basePhoneNumber}: ${extension}`);
            phoneNumber = basePhoneNumber;
        }

        const types: string[] = [];
        // Use exclusive checks for phone types
        if (/fax/i.test(phoneNumber)) {
          types.push('FAX', 'WORK');
        } else if (/m|cell|mob/i.test(phoneNumber)) {
          types.push('CELL');
        } else {
          types.push('WORK');
        }
        
        if (index === 0) {
            types.push('PREF');
        }

        const vcfNumber = phoneNumber.replace(/[^\d+]/g, ''); 
        if (vcfNumber) {
            // In v3.0, types are comma-separated values of the TYPE parameter
            parts.push(`TEL;TYPE=${types.join(',')}:${vcfNumber}`);
        }
    }
  });

  // Emails - formatted for v3.0
  contact.email.forEach((e, index) => {
    if (e) {
        const types = ['INTERNET'];
        if (index === 0) {
            types.push('PREF');
        }
        parts.push(`EMAIL;TYPE=${types.join(',')}:${e}`);
    }
  });
  
  // Websites
  contact.website.forEach(w => {
    if (w) parts.push(`URL:${w}`);
  });

  // Address
  const vcfAddress = formatAddressForVcf(contact.address);
  if (vcfAddress) {
    parts.push(vcfAddress);
  }
  
  // Notes - combine original notes with new notes from phone extensions and company research
  const researchNotes: string[] = [];
  if (research) {
    researchNotes.push('--- AI INSIGHTS ---');
    researchNotes.push(research.summary);
    researchNotes.push(`Industry: ${research.industry} | HQ: ${research.headquarters}`);
    
    // Minimal sources in notes
    if (research.links && research.links.length > 0) {
      const sourceNames = research.links.slice(0, 2).map(l => {
        try {
          return new URL(l.uri).hostname.replace('www.', '');
        } catch {
          return l.title.substring(0, 15);
        }
      });
      researchNotes.push(`Sources: ${sourceNames.join(', ')}`);
    }
    researchNotes.push('-------------------');
  }

  // Add research links as separate URLs
  if (research && research.links) {
    research.links.slice(0, 2).forEach(link => {
      if (link.uri) {
        // vCard 3.0 supports multiple URL fields
        parts.push(`URL;TYPE=SOURCE:${link.uri}`);
      }
    });
  }

  const combinedNotes = [contact.notes, ...extensionNotes, ...researchNotes].filter(Boolean).join('\\n');
  if (combinedNotes) {
    // vCard spec requires escaping newlines.
    const escapedNotes = combinedNotes.replace(/\n/g, '\\n');
    parts.push(`NOTE:${escapedNotes}`);
  }
  
  parts.push(`REV:${new Date().toISOString()}`);
  parts.push('END:VCARD');

  // Use CRLF (\r\n) line endings for strict vCard compliance
  return parts.join('\r\n');
};

/**
 * Saves the generated vCard content as a .vcf file or shares it using the Web Share API.
 *
 * @param contact - The contact information.
 * @param cardImageBase64 - Fallback image for the contact photo.
 * @param includeCardAsPhoto - Flag to determine if the full card image should be embedded.
 * @param research - Optional company research details.
 */
export const saveOrShareVcf = async (
  contact: ContactInfo, 
  cardImageBase64: string | null, 
  includeCardAsPhoto: boolean,
  research?: CompanyResearch | null
) => {
  const vcfContent = generateVcfContent(contact, cardImageBase64, includeCardAsPhoto, research);
  const blob = new Blob([vcfContent], { type: 'text/vcard;charset=utf-8' });
  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');
  const fileName = `${fullName.replace(/\s+/g, '_') || 'contact'}.vcf`;
  const vcfFile = new File([blob], fileName, { type: 'text/vcard' });

  // Use Web Share API if available for a native sharing experience on mobile
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [vcfFile] })) {
    try {
      await navigator.share({
        files: [vcfFile],
        title: `Contact card for ${fullName}`,
      });
      return; // Successfully shared
    } catch (error) {
      if (error instanceof DOMException && (error.name === 'AbortError' || error.name === 'NotAllowedError')) {
        // AbortError is user cancel, NotAllowedError is permission blocked (common in iframes)
        console.log(`Web Share API was ${error.name === 'AbortError' ? 'cancelled' : 'blocked by permission'}, falling back to download.`);
      } else {
        console.error("Web Share API failed, falling back to download:", error);
      }
    }
  }

  // Fallback to a download method
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  
  // This needs to be in the DOM to be 'clicked'
  document.body.appendChild(link);
  link.click();
  
  // Clean up
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
};
