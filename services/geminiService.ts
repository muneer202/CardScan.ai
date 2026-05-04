
import { GoogleGenAI, Type } from "@google/genai";
import type { ContactInfo, CompanyResearch } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // result is "data:image/jpeg;base64,LzlqLzRBQ..." or "data:application/pdf;base64,..."
            // We want to remove the prefix part.
            const result = reader.result as string;
            resolve(result.split(',')[1]);
        };
        reader.onerror = (error) => reject(error);
    });
};

const contactSchema = {
    type: Type.OBJECT,
    properties: {
        firstName: { type: Type.STRING, description: "The person's first name." },
        lastName: { type: Type.STRING, description: "The person's last name." },
        title: { type: Type.STRING, description: "Job title or position." },
        company: { type: Type.STRING, description: "Company or organization name." },
        phone: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of phone numbers. Each number should be in international E.164 format (e.g., +14155552671)."
        },
        email: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of email addresses."
        },
        website: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of websites or social media URLs."
        },
        address: {
            type: Type.OBJECT,
            description: "Structured mailing or office address.",
            properties: {
                street: { type: Type.STRING, description: "Street address (e.g., 123 Main St)." },
                city: { type: Type.STRING, description: "City or locality." },
                state: { type: Type.STRING, description: "State, province, or region." },
                zip: { type: Type.STRING, description: "Postal or ZIP code." },
                country: { type: Type.STRING, description: "Country." },
            },
        },
        notes: { type: Type.STRING, description: "Any other miscellaneous text, slogans, or secondary information from the card." },
        photo: { type: Type.STRING, description: "A base64 encoded string of the contact's portrait photo, if present on the business card. If no photo is present, this should be an empty string." }
    },
    required: ["firstName", "lastName", "title", "company", "phone", "email", "website", "address", "photo"]
};

const researchSchema = {
    type: Type.OBJECT,
    properties: {
        summary: { type: Type.STRING, description: "A brief summary of the company." },
        industry: { type: Type.STRING, description: "The industry the company operates in." },
        headquarters: { type: Type.STRING, description: "Location of the company's headquarters." },
        founded: { type: Type.STRING, description: "When the company was founded." },
        size: { type: Type.STRING, description: "Approximate number of employees or company size." },
    },
    required: ["summary", "industry", "headquarters"]
};

export const extractContactInfoFromImages = async (files: File[]): Promise<ContactInfo | null> => {
    try {
        const parts: any[] = [];
        
        for (const file of files) {
            const base64Data = await fileToBase64(file);
            parts.push({
                inlineData: {
                    mimeType: file.type,
                    data: base64Data,
                },
            });
        }

        parts.push({
            text: `Extract all contact information from these business card images (front and back). Be as detailed as possible.
- Separate the person's full name into 'firstName' and 'lastName' fields.
- If there's a portrait photo of the person on the card, extract it and provide it as a base64 encoded PNG string in the 'photo' field. If no photo is present, return an empty string for the 'photo' field.
- Infer the country from the address or phone number format.
- Format all phone numbers in the international E.164 format, including the '+' prefix (e.g., +14155552671).
- Break the address down into structured components (street, city, state, zip, country).
- Capture any slogans or extra details in the 'notes' field.
- If a field is not present, return an empty string, an empty array, or an empty object for the address.
- Format the output as JSON.`,
        });

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: parts,
            },
            config: {
                responseMimeType: 'application/json',
                responseSchema: contactSchema,
            },
        });

        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText) as ContactInfo;
        return data;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to analyze the files. The AI model could not be reached or returned an error.");
    }
};

export const researchCompany = async (companyName: string): Promise<CompanyResearch | null> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Research the company "${companyName}" and provide key details. Include summary, industry, headquarters, founded year, and size if available.`,
            config: {
                tools: [{ googleSearch: {} }],
                responseMimeType: 'application/json',
                responseSchema: researchSchema,
            },
        });

        const jsonText = response.text.trim();
        const data = JSON.parse(jsonText);
        
        const links = response.candidates?.[0]?.groundingMetadata?.groundingChunks
            ?.map((chunk: any) => ({
                title: chunk.web?.title || 'Source',
                uri: chunk.web?.uri || ''
            }))
            .filter((link: any) => link.uri) || [];

        return {
            ...data,
            links
        };
    } catch (error) {
        console.error("Error researching company:", error);
        return null;
    }
};
