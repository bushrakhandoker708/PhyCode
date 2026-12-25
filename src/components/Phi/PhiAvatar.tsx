import React from "react";
import type { Mood } from "@/phi/brain";
import { moodToPose, quillOn, quillSrc, type Pose } from "@/phi/quill";

/**
 * Phi: a golden spiral around a warm core, seeds at the golden angle, and one orbit.
 * Every point is calculated. Each state moves once and then rests, so a resting page costs no drawing work.
 */
const TURN = Math.PI * (3 - Math.sqrt(5));
const PHI = (1 + Math.sqrt(5)) / 2;
const at = (n: number) => Number(n.toFixed(2));

const SEEDS = Array.from({ length: 30 }, (_, i) => {
  const r = 3.1 * Math.sqrt(i + 5);
  return { x: at(32 + r * Math.cos(i * TURN)), y: at(32 + r * Math.sin(i * TURN)), size: at(0.55 + i * 0.026) };
});
/** A true golden spiral: every quarter turn it grows by φ. */
const SPIRAL = Array.from({ length: 61 }, (_, i) => {
  const angle = (i / 60) * Math.PI * 2.55;
  const r = 2.7 * PHI ** (angle / (Math.PI / 2));
  return `${i ? "L" : "M"}${at(32 + r * Math.cos(-angle))} ${at(32 + r * Math.sin(-angle))}`;
}).join("");

const Spiral: React.FC<{ mood?: Mood; className?: string }> = ({ mood = "idle", className = "h-14 w-14" }) => (
  <svg viewBox="0 0 64 64" className={`phi ${className}`} data-mood={mood} aria-hidden="true" focusable="false">
    <circle className="phi-ground" cx="32" cy="32" r="31" />
    <g className="phi-seeds">
      {SEEDS.map(({ x, y, size }) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={size} />
      ))}
    </g>
    <path className="phi-spiral" d={SPIRAL} pathLength={100} />
    <circle className="phi-halo" cx="32" cy="32" r="6.4" />
    <circle className="phi-core" cx="32" cy="32" r="3.4" />
    <g className="phi-orbit">
      <ellipse cx="32" cy="32" rx="28" ry="20.5" transform="rotate(-32 32 32)" pathLength={100} />
      <circle cx="55.7" cy="17.2" r="3" />
    </g>
    {/* Seen only while Phi explains (a note in the margin) or investigates (a measuring scale). */}
    <path className="phi-note" d="M40 45h13M40 49h9M36 37l4 8" pathLength={100} />
    <path className="phi-scale" d="M12 50h40M12 50v-5M20 50v-3M28 50v-5M36 50v-3M44 50v-5M52 50v-3" pathLength={100} />
  </svg>
);


/** The face of the bird inside the 550 × 550 picture: its centre and the radius that keeps the crest tip in. */
const FACE = { x: 0.545, y: 0.53, r: 0.235 };

interface QuillProps {
  pose: Pose;
  /** "mark": the round face for a 44 to 56 px button. "figure": the whole bird. */
  place?: "mark" | "figure";
  size?: number;
  reducedMotion?: boolean;
  /** Decorative by default: the button or heading beside it carries the name. */
  decorative?: boolean;
  className?: string;
  mood?: Mood;
}

/** Quill, one pose at a time, as an img so the gradients of two pictures never collide. The size is reserved, so nothing moves while it loads. */
export const Quill: React.FC<QuillProps> = ({ pose, place = "figure", size = place === "mark" ? 56 : 160, reducedMotion = false, decorative = true, className = "" }) => {
  const alt = decorative ? "" : `Phi, ${pose}`;
  const motion = reducedMotion ? "" : "quill-in motion-reduce:animate-none";
  if (place === "figure")
    return <img key={pose} src={quillSrc(pose)} alt={alt} width={size} height={size} decoding="async" draggable={false} className={`select-none ${motion} ${className}`} data-pose={pose} data-testid="quill" />;
  const big = size / (2 * FACE.r);
  return (
    <span className={`relative inline-block shrink-0 overflow-hidden rounded-full bg-[#0f3d44] ${className}`} style={{ width: size, height: size }} data-pose={pose} data-testid="quill">
      <img key={pose} src={quillSrc(pose)} alt={alt} width={big} height={big} decoding="async" draggable={false} className={`absolute max-w-none select-none ${motion}`} style={{ left: size / 2 - FACE.x * big, top: size / 2 - FACE.y * big }} />
    </span>
  );
};

/**
 * Phi's picture. With a pose and the Quill flag on, the bird; otherwise the golden spiral as before,
 * so leaving NEXT_PUBLIC_QUILL out brings the old look back everywhere.
 */
const PhiAvatar: React.FC<{ mood?: Mood; className?: string } & Partial<QuillProps>> = (props) => {
  if (props.pose && quillOn()) return <Quill {...props} pose={props.pose} />;
  return <Spiral mood={props.mood} className={props.className} />;
};
export { moodToPose };
export default PhiAvatar;
