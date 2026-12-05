import React from 'react';

interface ShieldLogoProps {
  variant?: 'hero' | 'sidebar' | 'mobile';
  className?: string;
}

/**
 * Exact Hunter's Shield emblem SVG preserved from the original 4 HTML screens.
 */
export const ShieldLogo: React.FC<ShieldLogoProps> = ({ variant = 'sidebar', className = '' }) => {
  if (variant === 'hero') {
    return (
      <svg
        className={`relative w-[90px] sm:w-[104px] h-[104px] sm:h-[118px] drop-shadow-[0_12px_14px_rgba(16,40,75,0.15)] ${className}`}
        viewBox="0 0 120 136"
        role="img"
        aria-label="Hunter's Shield emblem"
      >
        <defs>
          <linearGradient id="shieldBlueHero" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#2e88ed" />
            <stop offset="1" stopColor="#10284b" />
          </linearGradient>
        </defs>
        <path
          d="M60 5 108 22v39c0 33-20 55-48 69C32 116 12 94 12 61V22Z"
          fill="url(#shieldBlueHero)"
        />
        <path d="M60 17 96 30v31c0 25-14 43-36 55Z" fill="#159768" />
        <path d="M60 17 24 30v31c0 25 14 43 36 55Z" fill="#f4f8ff" />
        <path
          d="m39 66 14 14 29-32"
          fill="none"
          stroke="#f28a32"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  const outerFill = variant === 'mobile' ? '#1769d2' : '#ffffff';

  return (
    <svg
      className={className}
      viewBox="0 0 80 90"
      aria-hidden="true"
    >
      <path d="M40 4 70 15v25c0 21-12 36-30 46C22 76 10 61 10 40V15Z" fill={outerFill} />
      <path d="M40 13 62 21v19c0 16-8 28-22 37Z" fill="#159768" />
      <path d="M40 13 18 21v19c0 16 8 28 22 37Z" fill="#eaf2ff" />
      <path
        d="m28 43 8 8 17-19"
        fill="none"
        stroke="#f28a32"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
};
