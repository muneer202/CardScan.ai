import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Trash2, Phone, Mail, Briefcase, ExternalLink, Calendar } from 'lucide-react';
import { ContactInfo } from '../types';

interface SavedContactsListProps {
  contacts: ContactInfo[];
  onDelete: (id: string) => void;
  onSelect: (contact: ContactInfo) => void;
}

export const SavedContactsList: React.FC<SavedContactsListProps> = ({ contacts, onDelete, onSelect }) => {
  if (contacts.length === 0) {
    return (
      <div className="text-center py-12 bg-white/50 backdrop-blur-sm rounded-2xl border border-black/5">
        <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="w-8 h-8 text-indigo-400" />
        </div>
        <h3 className="text-lg font-medium text-gray-900">No saved contacts yet</h3>
        <p className="text-gray-500 mt-2">Scan a business card and save it to your list.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
          <User className="w-5 h-5 text-indigo-600" />
          Saved Contacts
          <span className="text-sm font-normal text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
            {contacts.length}
          </span>
        </h2>
      </div>
      
      <div className="grid grid-cols-1 gap-4">
        <AnimatePresence mode="popLayout">
          {contacts.map((contact) => (
            <motion.div
              key={contact.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="group bg-white hover:bg-indigo-50/30 border border-black/5 hover:border-indigo-200 rounded-xl p-4 transition-all duration-200 cursor-pointer relative overflow-hidden shadow-sm hover:shadow-md"
              onClick={() => onSelect(contact)}
            >
              <div className="flex items-start gap-4">
                {/* Photo or Placeholder */}
                <div className="flex-shrink-0">
                  {contact.photo ? (
                    <img 
                      src={contact.photo} 
                      alt={`${contact.firstName} ${contact.lastName}`}
                      className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
                      {contact.firstName[0]}{contact.lastName[0]}
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-gray-900 truncate group-hover:text-indigo-700 transition-colors">
                      {contact.firstName} {contact.lastName}
                    </h3>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (contact.id) onDelete(contact.id);
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                      title="Delete contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
                    {contact.company && (
                      <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                        <Briefcase className="w-3.5 h-3.5" />
                        {contact.company}
                      </span>
                    )}
                    {contact.email && contact.email[0] && (
                      <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                        <Mail className="w-3.5 h-3.5" />
                        {contact.email[0]}
                      </span>
                    )}
                  </div>
                  
                  {contact.createdAt && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold text-gray-400">
                      <Calendar className="w-3 h-3" />
                      Saved {new Date(contact.createdAt).toLocaleDateString()}
                    </div>
                  )}
                </div>
              </div>
              
              {/* Hover indicator */}
              <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <ExternalLink className="w-4 h-4 text-indigo-400" />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
