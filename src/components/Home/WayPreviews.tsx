import React from "react";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { useQuill } from "@/components/Phi/PhiProvider";

/*
 * Three small pictures for "Three ways in". They are drawn here, load nothing, and stop at their last frame with reduced motion.
 * The collision is head-on between two equal balls: the first stops and the second leaves with its speed, as momentum and energy require.
 */
const CSS = `
@keyframes way-a { 0% { transform: translateX(0) } 40%, 100% { transform: translateX(96px) } }
@keyframes way-b { 0%, 40% { transform: translateX(0) } 80%, 100% { transform: translateX(96px) } }
@keyframes way-route { from { stroke-dashoffset: 260 } to { stroke-dashoffset: 0 } }
.way-a { animation: way-a 3.2s ease-out infinite; }
.way-b { animation: way-b 3.2s ease-out infinite; }
.way-route { stroke-dasharray: 260; animation: way-route 3.2s ease-in-out infinite; }
`;
const BOX = "mb-4 block aspect-[16/7] w-full overflow-hidden rounded border border-line bg-[#0b0e0a]";

export const CollisionPreview = () => (
  <svg viewBox="0 0 320 140" className={BOX} role="img" aria-label="Two equal billiard balls: the first hits the second, stops, and the second rolls on.">
    <style>{CSS}</style>
    <rect x="10" y="20" width="300" height="100" rx="8" fill="#1f3b2b" stroke="#5a4a2a" strokeWidth="6" />
    <circle className="way-a" cx="60" cy="70" r="13" fill="#efe6c8" />
    <circle className="way-b" cx="182" cy="70" r="13" fill="#e2b33c" />
    <text x="20" y="134" fill="#a8a07e" fontSize="11" fontFamily="monospace">v₁ = 2 m/s → 0     v₂ = 0 → 2 m/s</text>
  </svg>
);

export const RoverCodePreview = () => (
  <svg viewBox="0 0 320 140" className={BOX} role="img" aria-label="Python code that asks Dijkstra's algorithm for the rover's route, beside a small map with the route drawn.">
    <style>{CSS}</style>
    <g fontFamily="monospace" fontSize="11">
      <text x="14" y="34" fill="#e2b33c">def</text><text x="40" y="34" fill="#efe6c8">route(grid):</text>
      <text x="26" y="56" fill="#efe6c8">return dijkstra(</text>
      <text x="38" y="74" fill="#efe6c8">grid, start, goal)</text>
      <text x="14" y="104" fill="#8fbf7a"># 38 moves, 93 energy</text>
    </g>
    <g transform="translate(184 18)">
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={(i % 6) * 20} y={Math.floor(i / 6) * 20} width="19" height="19" fill={`hsl(46, ${20 + ((i * 7) % 5) * 6}%, ${12 + ((i * 11) % 5) * 4}%)`} />
      ))}
      <path className="way-route" d="M10 90 V50 H70 V10 H110" fill="none" stroke="#f2c94c" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="10" cy="90" r="5" fill="#7fb3cc" />
      <rect x="104" y="4" width="12" height="12" fill="#c8553d" />
    </g>
  </svg>
);

export const PhiPreview = () => {
  const quill = useQuill();
  return (
    <div className={`${BOX} flex items-center gap-4 px-4`} aria-hidden="true">
      {!quill.hidden && <PhiAvatar pose="curious" place="figure" size={88} reducedMotion={quill.quiet} />}
      <p className="rounded-2xl border border-line bg-surface/80 px-4 py-2 text-base leading-snug">Your car stopped 14 m late. What happens in the 0.7 s before the brakes work?</p>
    </div>
  );
};
