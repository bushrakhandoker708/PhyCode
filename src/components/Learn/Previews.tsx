import React from "react";

/**
 * Light SVG pictures for the Learn page: no WebGL, so several can be on one screen. The motion is CSS, and it stops for reduced motion.
 * Each picture follows its physics: the moon's orbit is a circle, the push arrow grows with the force, the block floats at the depth
 * its density gives, and the sunflower's seeds sit at the golden angle.
 */
const FRAME = "block h-auto w-full";
const SKY = "#1d2a2f";

export const Orbit = () => (
  <svg viewBox="0 0 320 150" className={FRAME} role="img" aria-label="A satellite on a circular orbit around a planet">
    <rect width="320" height="150" fill={SKY} />
    <circle cx="160" cy="75" r="56" fill="none" stroke="#e8e0c8" strokeOpacity="0.3" strokeDasharray="4 5" />
    <circle cx="160" cy="75" r="22" fill="#4f7a8c" />
    <g className="motion-safe:animate-[spin_9s_linear_infinite]" style={{ transformOrigin: "160px 75px" }}>
      <circle cx="216" cy="75" r="6" fill="#e9b949" />
      <line x1="216" y1="75" x2="216" y2="45" stroke="#e9b949" strokeWidth="2" markerEnd="url(#arrow-o)" />
      <line x1="216" y1="75" x2="196" y2="75" stroke="#9fd0d6" strokeWidth="2" />
    </g>
    <defs>
      <marker id="arrow-o" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="#e9b949" />
      </marker>
    </defs>
    <text x="12" y="140" fill="#cfc6a8" fontSize="11">speed along the path, pull towards the planet</text>
  </svg>
);

export const Push = () => (
  <svg viewBox="0 0 320 150" className={FRAME} role="img" aria-label="A car pushed by a force, with its velocity arrow">
    <rect width="320" height="150" fill={SKY} />
    <rect y="112" width="320" height="38" fill="#3d3a22" />
    <g className="motion-safe:animate-[pulse_3s_ease-in-out_infinite]">
      <rect x="120" y="82" width="80" height="24" rx="6" fill="#e9b949" />
      <rect x="135" y="68" width="45" height="18" rx="5" fill="#e9b949" opacity="0.85" />
      <circle cx="140" cy="108" r="8" fill="#222" stroke="#cfc6a8" />
      <circle cx="182" cy="108" r="8" fill="#222" stroke="#cfc6a8" />
    </g>
    <line x1="60" y1="94" x2="116" y2="94" stroke="#e8e0c8" strokeWidth="3" />
    <path d="M116 88 L126 94 L116 100 z" fill="#e8e0c8" />
    <text x="56" y="84" fill="#e8e0c8" fontSize="11">force F</text>
    <line x1="205" y1="60" x2="275" y2="60" stroke="#9fd0d6" strokeWidth="3" />
    <path d="M275 54 L285 60 L275 66 z" fill="#9fd0d6" />
    <text x="225" y="50" fill="#9fd0d6" fontSize="11">a = F / m</text>
  </svg>
);

export const Float = () => {
  // A wooden block of density 600 kg/m³ in water floats with 60% of its height under the surface.
  const top = 70;
  const size = 50;
  const under = 0.6 * size;
  return (
    <svg viewBox="0 0 320 150" className={FRAME} role="img" aria-label="A wooden block floating with 60 percent of it under water">
      <rect width="320" height="150" fill={SKY} />
      <rect y={top} width="320" height={150 - top} fill="#2f5d6b" opacity="0.85" />
      <g className="motion-safe:animate-[bounce_4s_ease-in-out_infinite]">
        <rect x="135" y={top - (size - under)} width={size} height={size} fill="#b98a4a" />
      </g>
      <line x1="200" y1={top} x2="200" y2={top + under} stroke="#e8e0c8" />
      <text x="206" y={top + under / 2 + 4} fill="#e8e0c8" fontSize="11">60% under water</text>
    </svg>
  );
};

export const Sunflower = () => {
  const turn = (137.507764 * Math.PI) / 180;
  const seeds = Array.from({ length: 220 }, (_, i) => {
    const r = 4.2 * Math.sqrt(i + 1);
    return { x: 160 + r * Math.cos((i + 1) * turn), y: 75 + r * Math.sin((i + 1) * turn), i };
  });
  return (
    <svg viewBox="0 0 320 150" className={FRAME} role="img" aria-label="Sunflower seeds placed at the golden angle, 137.5 degrees apart">
      <rect width="320" height="150" fill={SKY} />
      {seeds.map(({ x, y, i }) => (
        <circle key={i} cx={x} cy={y} r="2.2" fill={i % 21 === 0 ? "#e8e0c8" : "#e9b949"} />
      ))}
    </svg>
  );
};

export const Cloud = () => (
  <svg viewBox="0 0 320 150" className={FRAME} role="img" aria-label="Water vapour rising from the sea into a cloud, and rain falling">
    <rect width="320" height="150" fill={SKY} />
    <circle cx="40" cy="30" r="14" fill="#e9b949" />
    <rect y="128" width="320" height="22" fill="#2f5d6b" />
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M ${60 + i * 26} 124 q 6 -10 0 -20 q -6 -10 0 -20`} stroke="#9fd0d6" strokeWidth="2" fill="none" opacity="0.7" />
    ))}
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={i} cx={170 + i * 36} cy={40 - (i % 2) * 8} rx="42" ry="18" fill="#e8e0c8" opacity="0.85" />
    ))}
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <line key={i} x1={160 + i * 24} y1={66 + (i % 3) * 14} x2={156 + i * 24} y2={78 + (i % 3) * 14} stroke="#9fd0d6" strokeWidth="2" className="motion-safe:animate-pulse" />
    ))}
    <text x="56" y="146" fill="#e8e0c8" fontSize="10">evaporation</text>
    <text x="210" y="14" fill="#e8e0c8" fontSize="10">condensation</text>
  </svg>
);
