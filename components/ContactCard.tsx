import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ContactInfo, StructuredAddress, CompanyResearch } from '../types';
import { VCardButton } from './VCardButton';
import { generateVcfContent } from '../utils/vcf';
import { 
  User, 
  Briefcase, 
  Phone, 
  Mail, 
  Globe, 
  MapPin, 
  FileText, 
  QrCode, 
  Download, 
  Copy, 
  Check,
  ExternalLink,
  Share2,
  Database,
  Save,
  Search,
  Building2,
  Info
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

declare const QRCode: any;

const InfoRow: React.FC<{ icon: React.ElementType; label: string; children: React.ReactNode; hasContent: boolean }> = ({ icon: Icon, label, children, hasContent }) => {
    if (!hasContent) return null;
    return (
        <div className="flex items-start space-x-4 group py-3 border-b border-zinc-100 last:border-0">
            <div className="flex-shrink-0 w-10 h-10 bg-zinc-50 rounded-xl flex items-center justify-center text-zinc-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all duration-300">
              <Icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-0.5">{label}</p>
                <div className="text-zinc-900 font-medium">{children}</div>
            </div>
        </div>
    );
};

const formatDisplayAddress = (address: StructuredAddress | null): string => {
  if (!address || typeof address !== 'object') return '';
  const parts: string[] = [];
  if (address.street) parts.push(address.street);
  const cityStateZip = [address.city, address.state].filter(Boolean).join(', ');
  if (cityStateZip || address.zip) {
    parts.push(`${cityStateZip} ${address.zip || ''}`.trim());
  }
  if (address.country) parts.push(address.country);
  return parts.join('\n').trim();
};

interface ContactCardProps {
  contact: ContactInfo;
  cardImageBase64: string | null;
  onSave?: (contact: ContactInfo) => Promise<void>;
  isUserLoggedIn?: boolean;
  research?: CompanyResearch | null;
  isResearching?: boolean;
}

export const ContactCard: React.FC<ContactCardProps> = ({ 
  contact, 
  cardImageBase64, 
  onSave, 
  isUserLoggedIn,
  research: researchProp,
  isResearching
}) => {
  const research = researchProp || contact.research;
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [isQrLoading, setIsQrLoading] = useState<boolean>(false);
  const [includeCardAsPhoto, setIncludeCardAsPhoto] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fullName = [contact.firstName, contact.lastName].filter(Boolean).join(' ');

  const handleSave = async () => {
    if (!onSave) return;
    setIsSaving(true);
    try {
      await onSave(contact);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to save contact", err);
    } finally {
      setIsSaving(false);
    }
  };

  const toggleQrCode = async () => {
    if (qrCodeUrl) {
      setQrCodeUrl(null);
      return;
    }

    setIsQrLoading(true);
    try {
      const vcfContent = generateVcfContent(contact, cardImageBase64, includeCardAsPhoto, research);
      const url = await QRCode.toDataURL(vcfContent, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 512,
        color: {
          dark: '#18181B',
          light: '#FFFFFF'
        }
      });
      setQrCodeUrl(url);
    } catch (err) {
      console.error("Failed to generate QR code", err);
    } finally {
      setIsQrLoading(false);
    }
  };

  const copyToClipboard = () => {
    const text = `
${fullName}
${contact.title} @ ${contact.company}
Phones: ${contact.phone.join(', ')}
Emails: ${contact.email.join(', ')}
Websites: ${contact.website.join(', ')}
Address: ${formatDisplayAddress(contact.address)}
    `.trim();
    
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const displayAddress = formatDisplayAddress(contact.address);

  return (
    <div className="bg-white rounded-[2rem] shadow-2xl shadow-zinc-200 border border-zinc-200 overflow-hidden animate-fade-in">
      {/* Hero Section */}
      <div className="relative p-8 bg-zinc-900 overflow-hidden">
        {/* Abstract Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 blur-[100px] rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 blur-[80px] rounded-full -ml-24 -mb-24" />
        
        <div className="relative flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-6">
          <div className="relative group">
            <div className="w-24 h-24 bg-zinc-800 rounded-3xl flex items-center justify-center overflow-hidden ring-4 ring-zinc-800/50 shadow-2xl transition-transform duration-500 group-hover:scale-105">
              {contact.photo ? (
                  <img src={`data:image/png;base64,${contact.photo}`} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                  <User className="w-10 h-10 text-zinc-600" />
              )}
            </div>
            {contact.photo && (
              <button 
                onClick={() => {
                  const link = document.createElement('a');
                  link.href = `data:image/png;base64,${contact.photo}`;
                  link.download = `${fullName}_photo.png`;
                  link.click();
                }}
                className="absolute -bottom-2 -right-2 p-2 bg-white text-zinc-900 rounded-xl shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                title="Download Photo"
              >
                <Download size={14} />
              </button>
            )}
          </div>
          
          <div className="flex-1 min-w-0 py-2">
            <h2 className="text-3xl font-extrabold text-white tracking-tight truncate">{fullName || 'Name Not Found'}</h2>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2">
              <span className="px-3 py-1 bg-zinc-800 text-zinc-400 text-xs font-bold uppercase tracking-wider rounded-full border border-zinc-700">{contact.title || 'No Title'}</span>
              {contact.company && <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider rounded-full border border-indigo-500/30">{contact.company}</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-8 space-y-2">
        <InfoRow icon={Phone} label="Phone Numbers" hasContent={contact.phone.length > 0}>
            <div className="flex flex-col space-y-1">
                {contact.phone.map((p, i) => p && (
                  <a key={i} href={`tel:${p}`} className="flex items-center gap-2 hover:text-indigo-600 transition-colors">
                    <span>{p}</span>
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
            </div>
        </InfoRow>

        <InfoRow icon={Mail} label="Email Addresses" hasContent={contact.email.length > 0}>
            <div className="flex flex-col space-y-1">
                {contact.email.map((e, i) => e && (
                  <a key={i} href={`mailto:${e}`} className="flex items-center gap-2 hover:text-indigo-600 transition-colors">
                    <span>{e}</span>
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
            </div>
        </InfoRow>
        
        <InfoRow icon={Globe} label="Websites" hasContent={contact.website.length > 0}>
            <div className="flex flex-col space-y-1">
                {contact.website.map((w, i) => w && (
                  <a key={i} href={w} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-indigo-600 transition-colors">
                    <span className="truncate max-w-[200px]">{w.replace(/^https?:\/\//, '')}</span>
                    <ExternalLink size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))}
            </div>
        </InfoRow>
        
        <InfoRow icon={MapPin} label="Address" hasContent={!!displayAddress}>
            <p className="whitespace-pre-wrap leading-relaxed">{displayAddress}</p>
        </InfoRow>

        <InfoRow icon={FileText} label="Notes" hasContent={!!contact.notes}>
            <p className="text-sm text-zinc-500 italic leading-relaxed">{contact.notes}</p>
        </InfoRow>

        {/* Company Research Section */}
        <AnimatePresence>
          {(isResearching || research) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mt-6 pt-6 border-t border-zinc-100"
            >
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Search size={16} />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-900">Company Insights</h3>
                {isResearching && (
                  <div className="flex gap-1 ml-auto">
                    <div className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1 h-1 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                )}
              </div>

              {research ? (
                <div className="space-y-4">
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {research.summary}
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Industry</p>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                        <Building2 size={12} className="text-zinc-400" />
                        {research.industry}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Headquarters</p>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                        <MapPin size={12} className="text-zinc-400" />
                        {research.headquarters}
                      </div>
                    </div>
                    {research.founded && (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Founded</p>
                        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                          <Info size={12} className="text-zinc-400" />
                          {research.founded}
                        </div>
                      </div>
                    )}
                    {research.size && (
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Company Size</p>
                        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
                          <User size={12} className="text-zinc-400" />
                          {research.size}
                        </div>
                      </div>
                    )}
                  </div>

                  {research.links.length > 0 && (
                    <div className="pt-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2">Sources</p>
                      <div className="flex flex-wrap gap-2">
                        {research.links.slice(0, 3).map((link, idx) => (
                          <a 
                            key={idx}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-zinc-50 border border-zinc-100 rounded-lg text-[10px] font-bold text-zinc-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-100 transition-all"
                          >
                            <ExternalLink size={10} />
                            <span className="truncate max-w-[100px]">{link.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-400 italic">Searching for more details about {contact.company}...</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Actions Section */}
      <div className="p-8 bg-zinc-50 border-t border-zinc-100 space-y-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <VCardButton 
            contact={contact} 
            cardImageBase64={cardImageBase64} 
            includeCardAsPhoto={includeCardAsPhoto} 
            research={research}
            className="flex-1 !rounded-2xl !py-4 !bg-indigo-600 hover:!bg-indigo-700 shadow-xl shadow-indigo-100"
          />
          {onSave && (
            <button
              onClick={handleSave}
              disabled={isSaving || !isUserLoggedIn}
              className={cn(
                "flex items-center justify-center gap-2 px-6 py-4 font-bold rounded-2xl transition-all active:scale-95 flex-1",
                saveSuccess 
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200" 
                  : "bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 disabled:cursor-not-allowed"
              )}
              title={!isUserLoggedIn ? "Sign in to save contacts" : "Save to your list"}
            >
              {isSaving ? (
                <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              ) : saveSuccess ? (
                <Check size={20} className="text-emerald-600" />
              ) : (
                <Database size={20} className="text-indigo-600" />
              )}
              <span>{saveSuccess ? 'Saved!' : isSaving ? 'Saving...' : 'Save'}</span>
            </button>
          )}
          <button
            onClick={copyToClipboard}
            className="flex items-center justify-center gap-2 px-6 py-4 bg-white border border-zinc-200 text-zinc-700 font-bold rounded-2xl hover:bg-zinc-100 transition-all active:scale-95"
          >
            {copied ? <Check size={20} className="text-emerald-600" /> : <Copy size={20} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-4">
          <button
            onClick={toggleQrCode}
            disabled={isQrLoading}
            className="flex items-center gap-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 transition-colors uppercase tracking-widest"
          >
            <QrCode size={18} />
            {isQrLoading ? 'Generating...' : (qrCodeUrl ? 'Hide QR Code' : 'Show QR Code')}
          </button>
          
          <div className="w-1 h-1 bg-zinc-300 rounded-full" />
          
          <label className="flex items-center gap-2 cursor-pointer group">
            <input 
              type="checkbox"
              checked={includeCardAsPhoto}
              onChange={(e) => setIncludeCardAsPhoto(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs font-bold text-zinc-500 group-hover:text-zinc-900 transition-colors uppercase tracking-widest">Include Card Scan</span>
          </label>
        </div>

        <AnimatePresence>
          {qrCodeUrl && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="p-6 bg-white rounded-3xl border border-zinc-200 flex flex-col items-center space-y-4 shadow-inner">
                <div className="p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                  <img src={qrCodeUrl} alt="QR Code" className="w-48 h-48" />
                </div>
                <div className="text-center space-y-1">
                  <p className="text-sm font-bold text-zinc-900">Scan to Save</p>
                  <p className="text-xs text-zinc-500">Point your phone camera at the code to instantly add this contact.</p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
