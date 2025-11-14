
import React from 'react';

const SparklesIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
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
    <path d="m12 3-1.9 3.8-3.8 1.9 3.8 1.9L12 14.4l1.9-3.8 3.8-1.9-3.8-1.9L12 3Z" />
    <path d="M5 21 7 17l4-2-4-2-2-4-2 4-4 2 4 2 2 4Z" />
    <path d="M19 21 17 17l4-2-4-2-2-4-2 4-4 2 4 2 2 4Z" />
  </svg>
);

export default SparklesIcon;
