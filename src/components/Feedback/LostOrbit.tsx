import React from "react";

/** A planet that has left its orbit, and the place where it should be. Used on the error pages. */
const LostOrbit: React.FC<{ className?: string }> = ({ className = "" }) => (
  <svg viewBox="0 0 640 520" className={`h-auto w-full ${className}`} aria-hidden="true">
    <g fill="none" strokeLinecap="round">
      <ellipse cx="270" cy="300" rx="225" ry="165" transform="rotate(-18 270 300)" stroke="#D2A227" strokeWidth="1.6" pathLength="100" strokeDasharray="78 22" strokeDashoffset="-4" />
      <path d="M442 171Q470 150 492 122" stroke="#CCC29F" strokeWidth="1.4" strokeDasharray="1 7" />
      <path d="M426 171h32M442 155v32" stroke="#F4EACD" strokeWidth="1.3" />
      <circle cx="442" cy="171" r="10" stroke="#F4EACD" strokeWidth="1.3" strokeDasharray="3 3" />
    </g>
    <circle cx="415" cy="253" r="9" fill="#E2C040" />
    <image href="/art/planet.webp" x="468" y="0" width="150" height="150" />
    <text x="416" y="177" textAnchor="end" className="font-heading" fill="rgb(var(--ink))" fontSize="21" fontStyle="italic">
      expected here
    </text>
  </svg>
);

export default LostOrbit;
