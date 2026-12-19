import React from "react";

// Thirteen petals round a dark head, with an orbit. public/icon.svg and the Gravity Lab header show the same drawing.
const MARK = (
  <>
    {Array.from({ length: 13 }, (_, i) => (
      <path key={i} d="M21 14C18.4 10.5 18.8 6.5 21 3.6C23.2 6.5 23.6 10.5 21 14Z" transform={`rotate(${((360 * i) / 13).toFixed(1)} 21 21)`} fill={i % 2 ? "#E3B324" : "#F1D254"} />
    ))}
    <circle cx="21" cy="21" r="8" fill="#5C300D" />
    <circle cx="21" cy="21" r="4.6" fill="#2A1505" />
  </>
);

export const OrbitMark: React.FC<{ className?: string }> = ({ className = "h-10 w-10" }) => (
  <svg viewBox="0 0 42 42" className={className} aria-hidden="true">
    {MARK}
    <ellipse cx="21" cy="21" rx="20" ry="6.5" transform="rotate(-35 21 21)" fill="none" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="36.2" cy="8.6" r="2.4" fill="currentColor" />
  </svg>
);

const Logo: React.FC = () => (
  <span className="inline-flex items-center gap-2.5 font-heading text-2xl font-semibold tracking-tight text-heading">
    <OrbitMark />
    PhyCode
  </span>
);

export default Logo;
