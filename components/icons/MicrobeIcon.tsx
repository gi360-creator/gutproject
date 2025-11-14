
import React from 'react';

const MicrobeIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M12 2a10 10 0 1 0 10 10" />
    <path d="M12 12a5 5 0 1 0-5-5" />
    <path d="m12 12 4 4" />
    <path d="m18 12 2-2" />
    <path d="M6 12 4 14" />
    <path d="M12 6 14 4" />
    <path d="m12 18-2 2" />
  </svg>
);

export default MicrobeIcon;
