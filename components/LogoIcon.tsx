import React from 'react';

export const LogoIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <rect x="3" y="8" width="26" height="16" rx="4" className="fill-blue-600" />
      <rect x="5" y="10" width="22" height="12" rx="2" className="fill-white" />

      <path d="M9 14H18" className="stroke-gray-400" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9 18H15" className="stroke-gray-400" strokeWidth="1.5" strokeLinecap="round" />

      <g className="stroke-blue-500" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 14L23 13L24 14" />
        <path d="M22 18L23 19L24 18" />
        <path d="M20 16L19 15L20 14" />
        <path d="M26 16L27 15L26 14" />
      </g>
    </svg>
);
