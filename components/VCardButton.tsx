import React from 'react';
import { saveOrShareVcf } from '../utils/vcf';
import type { ContactInfo, CompanyResearch } from '../types';

const UserPlusIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0ZM3 19.235v-.11a6.375 6.375 0 0 1 12.75 0v.109A12.318 12.318 0 0 1 9.374 21c-2.331 0-4.512-.645-6.374-1.766Z" />
    </svg>
);


interface VCardButtonProps {
  contact: ContactInfo;
  className?: string;
  cardImageBase64: string | null;
  includeCardAsPhoto: boolean;
  research?: CompanyResearch | null;
}

export const VCardButton: React.FC<VCardButtonProps> = ({ 
  contact, 
  className = '', 
  cardImageBase64, 
  includeCardAsPhoto,
  research
}) => {
  const handleSave = async () => {
    await saveOrShareVcf(contact, cardImageBase64, includeCardAsPhoto, research);
  };

  return (
    <button
      onClick={handleSave}
      className={`w-full inline-flex items-center justify-center px-4 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors shadow-sm ${className}`}
    >
      <UserPlusIcon className="w-5 h-5 mr-3" />
      Save Contact
    </button>
  );
};