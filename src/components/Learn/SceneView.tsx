import React, { useEffect, useRef, useState } from "react";
import { valueOf, type Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";

/** The physical picture beside the equation. Positions are calculated from the same values as the number. Colours: gold is the law, green the object, coral motion. */
const GOLD = "rgb(var(--link))";
const GREEN = "rgb(var(--accent))";
const CORAL = "#F4A684";
const INK = "rgb(var(--ink))";
const MUTED = "rgb(var(--muted))";

const Arrow: React.FC<{ x: number; y: number; dx: number; dy: number; color: string; label?: string }> = ({ x, y, dx, dy, color, label }) => {
  const size = Math.hypot(dx, dy);
  if (size < 2) return null;
  const [ux, uy] = [dx / size, dy / size];
  const tip = [x + dx, y + dy];
  return (
    <g stroke={color} fill={color} strokeWidth="3">
      <line x1={x} y1={y} x2={tip[0] - ux * 8} y2={tip[1] - uy * 8} />
      <path d={`M${tip[0]} ${tip[1]}l${-ux * 12 - uy * 6} ${-uy * 12 + ux * 6}l${uy * 12} ${-ux * 12}z`} stroke="none" />
      {label && <text x={tip[0] + ux * 14 + (Math.abs(ux) < 0.3 ? 12 : 0)} y={tip[1] + uy * 14 + 5} textAnchor={ux < -0.3 ? "end" : "start"} stroke="none">{label}</text>}
    </g>
  );
};

/** Time from 0 to 1, when the student presses play. */
function usePlay(seconds: number, key: string) {
  const [part, setPart] = useState<number | null>(null);
  const frame = useRef(0);
  useEffect(() => {
    setPart(null);
    return () => cancelAnimationFrame(frame.current);
  }, [key]);
  const play = () => {
    cancelAnimationFrame(frame.current);
    const began = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - began) / (seconds * 1000));
      setPart(p);
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };
  return { part: part ?? 1, play, playing: part !== null && part < 1 };
}

const SceneView: React.FC<{ equation: Equation; values: Env }> = ({ equation, values }) => {
  const result = valueOf(equation, values);
  const { part, play, playing } = usePlay(equation.scene === "throw" ? 1.8 : 2.5, JSON.stringify(values));
  const moving = equation.scene === "throw" || equation.id === "velocity" || equation.id === "displacement";
  let body: React.ReactNode = null;
  let words = "";

  if (equation.scene === "orbit") {
    const simple = equation.id === "gravity";
    const reach = simple ? values.r / 4 : values.r / 4.3e7;
    const planet = simple ? 32 : 26;
    const x = 130 + reach * 350;
    const arrow = simple ? 100 * result : 12 + (result / 12000) * 90;
    words = simple ? `A probe at ${show(values.r)} radii from the centre of a planet. The arrow shows ${show(result)} of the pull at r = 1.` : `A satellite on a circle moves at ${show(result)} m/s.`;
    body = (
      <>
        <circle cx="130" cy="150" r={x - 130} fill="none" stroke={GOLD} strokeDasharray="3 6" opacity="0.7" />
        <circle cx="130" cy="150" r={planet} fill="#A96719" />
        <circle cx="122" cy="142" r={planet * 0.7} fill="#E2B943" opacity="0.45" />
        <line x1="130" y1="150" x2={x} y2="150" stroke={MUTED} strokeDasharray="2 4" />
        <text x={(130 + x) / 2 + 12} y="172" fill={MUTED} textAnchor="middle">r</text>
        {simple ? <Arrow x={x} y={150} dx={-Math.max(arrow, 4)} dy={0} color={CORAL} /> : <Arrow x={x} y={150} dx={0} dy={-arrow} color={CORAL} label="v" />}
        <circle cx={x} cy="150" r="8" fill={GREEN} />
        {simple && <text x={x} y="128" fill={INK} textAnchor="middle">pull {show(result)}</text>}
      </>
    );
  } else if (equation.scene === "track") {
    const { u = 0, a = 0, t = 0 } = values;
    const time = t * part;
    const span = 600; // metres, so that the scale does not jump while a slider moves
    const s = u * time + (a * time * time) / 2;
    const still = !moving;
    const x = still ? 150 : 280 + (s / span) * 460;
    const speed = still ? (values.v ?? result) : u + a * time;
    const mass = values.m ?? 10;
    const size = 26 + Math.sqrt(mass) * 4;
    words = still ? `An object of ${show(mass)} kg. The result is ${show(result)} ${equation.unit}.` : `After ${show(Number(time.toFixed(2)))} s the car is ${show(Number(s.toFixed(2)))} m from the start and moves at ${show(Number(speed.toFixed(2)))} m/s.`;
    body = (
      <>
        <line x1="20" x2="540" y1="210" y2="210" stroke={MUTED} />
        {!still && [-200, 0, 200].map((m) => (
          <g key={m} fill={MUTED} stroke={MUTED}>
            <line x1={280 + (m / span) * 460} x2={280 + (m / span) * 460} y1="210" y2="218" />
            <text x={280 + (m / span) * 460} y="236" textAnchor="middle" stroke="none">{m} m</text>
          </g>
        ))}
        <rect x={x - size / 2} y={210 - size} width={size} height={size} rx="3" fill={GREEN} />
        <Arrow x={x + (speed < 0 ? -size / 2 : size / 2)} y={210 - size / 2} dx={Math.sign(speed) * Math.min(220, Math.abs(speed) * (equation.id === "second-law" ? 4 : 5))} dy={0} color={CORAL} label={equation.id === "second-law" ? "a" : "v"} />
        {equation.id === "second-law" && <Arrow x={x - size / 2 - 8 - values.F} y={210 - size / 2} dx={values.F} dy={0} color={GOLD} />}
        {equation.id === "kinetic-energy" && <rect x="40" y="40" width={Math.max(1, (result / 10000) * 480)} height="16" fill={GOLD} />}
        {equation.id === "kinetic-energy" && <text x="40" y="78" fill={INK}>Energy</text>}
      </>
    );
  } else if (equation.scene === "throw") {
    const { v, angle, g } = values;
    const rad = (angle * Math.PI) / 180;
    const total = (2 * v * Math.sin(rad)) / g;
    const top = (v * Math.sin(rad)) ** 2 / (2 * g);
    const scale = Math.min(500 / Math.max(result, 1), 210 / Math.max(top, 1), 12);
    const path = Array.from({ length: 41 }, (_, i) => (total * part * i) / 40).map((t) => [30 + v * Math.cos(rad) * t * scale, 250 - (v * Math.sin(rad) * t - (g * t * t) / 2) * scale]);
    const [bx, by] = path[path.length - 1];
    words = `Thrown at ${angle}° and ${show(v)} m/s, the ball rises to ${show(Number(top.toFixed(2)))} m and lands after ${show(Number(result.toFixed(2)))} m.`;
    body = (
      <>
        <line x1="20" x2="540" y1="250" y2="250" stroke={MUTED} />
        <path d={path.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("")} fill="none" stroke={GREEN} strokeWidth="2.5" />
        <Arrow x={30} y={250} dx={70 * Math.cos(rad)} dy={-70 * Math.sin(rad)} color={CORAL} />
        <circle cx={bx} cy={by} r="7" fill={GOLD} />
        {part === 1 && <text x={Math.min(Math.max(bx, 60), 500)} y="276" textAnchor="middle" fill={INK}>{show(Number(result.toFixed(2)))} m</text>}
      </>
    );
  } else if (equation.scene === "tank") {
    const { h } = values;
    const y = 40 + h * 21;
    words = `A diver ${show(h)} m under the surface. The extra pressure is ${show(result)} Pa.`;
    body = (
      <>
        <rect x="60" y="40" width="440" height="225" fill="#464A32" opacity="0.75" />
        <line x1="60" x2="500" y1="40" y2="40" stroke={GREEN} strokeWidth="2" />
        <line x1="120" x2="120" y1="40" y2={y} stroke={MUTED} strokeDasharray="3 4" />
        <text x="132" y={(40 + y) / 2 + 5} fill={INK}>h</text>
        {[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => {
          const size = 10 + (result / 325000) * 50;
          return <Arrow key={`${dx}${dy}`} x={280 + dx * (14 + size)} y={y + dy * (14 + size)} dx={-dx * size} dy={-dy * size} color={CORAL} />;
        })}
        <circle cx="280" cy={y} r="10" fill={GOLD} />
      </>
    );
  } else {
    const { V } = values;
    const side = Math.max(6, Math.cbrt(V) * 120);
    const size = 6 + (result / 32500) * 190;
    words = `${show(V)} m³ under the surface. The fluid pushes up with ${show(result)} N.`;
    body = (
      <>
        <rect x="40" y="110" width="480" height="160" fill="#464A32" opacity="0.75" />
        <line x1="40" x2="520" y1="110" y2="110" stroke={GREEN} strokeWidth="2" />
        <rect x={280 - side / 2} y={112} width={side} height={side} fill="#A96719" stroke={GOLD} />
        <Arrow x={280} y={108} dx={0} dy={-Math.min(size, 96)} color={CORAL} label="B" />
      </>
    );
  }
  return (
    <figure>
      <svg viewBox="0 0 560 290" role="img" aria-label={words} className="night w-full rounded bg-paper font-sans text-[15px] max-sm:text-[24px]">
        {body}
      </svg>
      <figcaption className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
        <span>{words}</span>
        {moving && (
          <button type="button" onClick={play} disabled={playing} className="min-h-[44px] font-semibold text-link underline underline-offset-4 disabled:opacity-60">
            {playing ? "Moving…" : "Play the motion"}
          </button>
        )}
      </figcaption>
    </figure>
  );
};

export default SceneView;
