import React from "react";
import { seedAt, GOLDEN_ANGLE } from "@/components/Brand/Sunflower";

const PETAL = "M0 0C-13-22-12-62 4-92C20-64 17-20 0 0Z";
// Where each petal has landed or still falls: x, y, turn, size.
const FALLEN = [
  [70, 300, 78, 0.8], [130, 322, -64, 0.95], [205, 316, 96, 0.75], [300, 326, -82, 1], [372, 308, 66, 0.85], [455, 322, -100, 0.9],
  [196, 250, 28, 0.6], [338, 262, -32, 0.65], [492, 60, 50, 0.6],
];

/** A bare seed head carries the error number; its petals lie on the ground. Used on the error pages. */
const FallenPetals: React.FC<{ code: "404" | "500" }> = ({ code }) => (
  <svg viewBox="0 0 520 380" className="h-auto w-full" aria-hidden="true">
    <defs>
      <linearGradient id="petal" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#B1680C" />
        <stop offset="0.55" stopColor="#F1D254" />
        <stop offset="1" stopColor="#8A4A0B" />
      </linearGradient>
      <filter id="brush">
        <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="3" seed="9" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="9" />
      </filter>
    </defs>
    {/* The seed head stands for the middle zero. */}
    {[code[0], code[2]].map((digit, i) => (
      <text key={i} x={i ? 415 : 105} y="215" textAnchor="middle" fontSize="220" fontWeight="600" fill="rgb(var(--line))" className="font-heading">
        {digit}
      </text>
    ))}
    <g transform="translate(260 140)">
      {Array.from({ length: 420 }, (_, i) => {
        const { x, y, r } = seedAt(i + 1, GOLDEN_ANGLE);
        return <circle key={i} cx={(x * 0.82).toFixed(1)} cy={(y * 0.82).toFixed(1)} r={(1.4 + r / 70).toFixed(1)} fill={r > 70 ? "#B1680C" : r > 42 ? "#7E4B1C" : "#5C300D"} />;
      })}
    </g>
    <g filter="url(#brush)">
      {FALLEN.map(([x, y, turn, size], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
          <path d={PETAL} fill="url(#petal)" />
          <path d="M0-4C-3-32 0-62 4-86M1-6C7-34 8-58 5-84" fill="none" stroke="#7A4208" strokeOpacity="0.6" strokeWidth="1.4" />
        </g>
      ))}
    </g>
  </svg>
);

export default FallenPetals;
