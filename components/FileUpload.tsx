
import React, { useRef, useState, useCallback } from 'react';

const UploadIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0l-3.75 3.75M12 9.75l3.75 3.75M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H9.75M4.5 19.5H3.75a1.125 1.125 0 0 1-1.125-1.125V5.625A1.125 1.125 0 0 1 3.75 4.5h16.5a1.125 1.125 0 0 1 1.125 1.125v12.75a1.125 1.125 0 0 1-1.125 1.125H19.5" />
  </svg>
);

const CameraIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" {...props}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 0 1 5.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 0 0-1.134-.175 2.31 2.31 0 0 1-1.64-1.055l-.822-1.316a2.192 2.192 0 0 0-1.736-1.039 48.776 48.776 0 0 0-5.232 0 2.192 2.192 0 0 0-1.736 1.039l-.821 1.316Z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM18.75 10.5h.008v.008h-.008V10.5Z" />
  </svg>
);

interface FileUploadProps {
  onFileChange: (file: File | null) => void;
  disabled: boolean;
  onOpenCamera: () => void;
  label: string;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileChange, disabled, onOpenCamera, label }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileSelect = (file: File | null) => {
    if (file) {
      onFileChange(file);
    } else {
      onFileChange(null);
    }
  };
  
  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setIsDragging(true);
  };
  
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files?.[0] || null;
    if (file) {
      handleFileSelect(file);
      // reset file input value to allow uploading the same file again
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };
  
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    handleFileSelect(file);
  };

  const handleContainerClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200">
      <div 
        onClick={handleContainerClick}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={`relative flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors duration-200 ease-in-out
          ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-gray-50 hover:bg-blue-50 hover:border-blue-400'}
          ${isDragging ? 'border-blue-500 bg-blue-100' : 'border-gray-300'}
        `}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleInputChange}
          accept="image/png, image/jpeg, image/webp, application/pdf"
          className="hidden"
          disabled={disabled}
          aria-hidden="true"
        />
        <div className="flex flex-col items-center justify-center text-center">
            <div className={`transition-transform duration-200 ${isDragging ? 'scale-110' : ''}`}>
                <UploadIcon className={`w-12 h-12 mb-4 ${isDragging ? 'text-blue-600' : 'text-gray-400'}`} />
            </div>
            <p className="text-lg font-semibold text-gray-700">
                Drag & drop {label} here
            </p>
            <p className="mt-1 text-sm text-gray-500">
                (JPG, PNG, WebP, or PDF)
            </p>
            <p className="mt-1 text-xs text-gray-400">
                or <span className="font-semibold text-blue-600">click to browse</span>
            </p>
        </div>
      </div>
      <div className="flex items-center my-4 px-2">
        <div className="flex-grow border-t border-gray-200"></div>
        <span className="flex-shrink mx-4 text-sm font-medium text-gray-400">OR</span>
        <div className="flex-grow border-t border-gray-200"></div>
      </div>
      <div className="px-2 pb-2">
         <button
            onClick={onOpenCamera}
            disabled={disabled}
            className="w-full inline-flex items-center justify-center px-6 py-3 border border-gray-300 text-base font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          <CameraIcon className="w-5 h-5 mr-3" />
          Use Camera to Scan
        </button>
      </div>
    </div>
  );
};
