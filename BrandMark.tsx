import React from 'react';

interface BrandMarkProps {
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ className = 'w-7 h-7' }) => {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="donish-grad-primary" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
        <linearGradient id="donish-grad-inner" x1="10" y1="8" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#C084FC" />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="9"
        fill="#101730"
        stroke="url(#donish-grad-primary)"
        strokeWidth="1.5"
      />
      <path
        d="M18 7.5L26.5 18L18 28.5L9.5 18L18 7.5Z"
        stroke="url(#donish-grad-primary)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M18 12.5L22.5 18L18 23.5L13.5 18L18 12.5Z"
        fill="url(#donish-grad-inner)"
        fillOpacity="0.88"
      />
    </svg>
  );
};
