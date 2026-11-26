import React from 'react';

interface LogoProps {
  variant?: 'full' | 'mark' | 'horizontal';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  variant = 'full',
  size = 'md',
  showTagline = true,
  className = '',
}) => {
  // Dimensions scaling based on size prop
  const sizeScales = {
    sm: { icon: 32, titleText: 'text-base', taglineText: 'text-[8px]' },
    md: { icon: 44, titleText: 'text-xl', taglineText: 'text-[10px]' },
    lg: { icon: 64, titleText: 'text-3xl', taglineText: 'text-xs' },
  };

  const currentScale = sizeScales[size];

  // Vector SVG Icon Mark
  const IconMark = (
    <svg
      width={currentScale.icon}
      height={currentScale.icon}
      viewBox="0 0 200 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      {/* Tilted Orbital Ring */}
      <ellipse
        cx="100"
        cy="100"
        rx="78"
        ry="24"
        transform="rotate(-22 100 100)"
        stroke="#99f6e4"
        strokeWidth="4"
        strokeOpacity="0.85"
      />

      {/* Main Outer Dark Ring Segment */}
      <path
        d="M 100 20 A 80 80 0 1 0 180 100"
        stroke="#1e293b"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* Outer Orange Accent Ring Arc Segment */}
      <path
        d="M 100 20 A 80 80 0 0 1 180 100"
        stroke="#f97316"
        strokeWidth="10"
        strokeLinecap="round"
      />

      {/* 4 Green/Teal Spherical Data Nodes */}
      {/* Top Node (12 o'clock) */}
      <circle cx="100" cy="20" r="10" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />
      {/* Right Node (3 o'clock) */}
      <circle cx="180" cy="100" r="10" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />
      {/* Bottom Node (6 o'clock) */}
      <circle cx="100" cy="180" r="10" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />
      {/* Left Node (9 o'clock) */}
      <circle cx="20" cy="100" r="10" fill="#0d9488" stroke="#ffffff" strokeWidth="2.5" />

      {/* Central Bold 'K' Lettermark */}
      {/* Vertical Stem of 'K' (Dark Charcoal) */}
      <rect x="74" y="60" width="16" height="80" rx="3" fill="#1e293b" />
      
      {/* Upper & Lower Diagonal Arms of 'K' (Orange) */}
      <path
        d="M 88 102 L 132 62 C 134 60 138 62 138 65 L 138 72 C 138 74 136 76 134 78 L 102 106 L 138 136 C 140 138 140 142 138 144 L 132 148 C 130 150 126 149 124 146 L 88 112 Z"
        fill="#ea580c"
      />
    </svg>
  );

  if (variant === 'mark') {
    return <div className={`inline-flex ${className}`}>{IconMark}</div>;
  }

  return (
    <div className={`inline-flex flex-col items-center select-none ${className}`}>
      <div className="flex items-center gap-3">
        {IconMark}
        <div className="flex flex-col">
          <div className={`${currentScale.titleText} font-extrabold tracking-tight leading-none`}>
            <span className="text-slate-900 font-extrabold">Kriti</span>
            <span className="text-teal-700 font-black">Sphere</span>
          </div>
          {showTagline && (
            <p className={`${currentScale.taglineText} text-slate-500 font-bold tracking-[0.2em] mt-1 uppercase`}>
              EVERY SITE. EVERY WORKER. EVERY RUPEE.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
