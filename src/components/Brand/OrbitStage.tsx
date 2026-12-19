import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

// One body on a Kepler orbit around the Sun: semi-major axis 1 AU, so one turn is one year.
const ECCENTRICITY = 0.45;
const AU = 150; // drawing units
const MINOR = AU * Math.sqrt(1 - ECCENTRICITY ** 2);
const SECONDS_PER_YEAR = 14;
const EARTH_SPEED = 29.78; // km/s on a circle of 1 AU

/** Position, distance (AU) and speed (km/s) after `turn` of the orbit, counted from the nearest point. */
export function keplerState(turn: number) {
  const mean = 2 * Math.PI * (turn % 1);
  let anomaly = mean;
  for (let i = 0; i < 8; i++) anomaly -= (anomaly - ECCENTRICITY * Math.sin(anomaly) - mean) / (1 - ECCENTRICITY * Math.cos(anomaly));
  const distance = 1 - ECCENTRICITY * Math.cos(anomaly);
  return {
    x: AU * (Math.cos(anomaly) - ECCENTRICITY),
    y: MINOR * Math.sin(anomaly),
    distance,
    speed: EARTH_SPEED * Math.sqrt(2 / distance - 1),
  };
}

const START = 0.16;

/** A real orbit: the body is fast near the Sun and slow far away. It stands still for reduced motion. */
const OrbitStage: React.FC<{ className?: string }> = ({ className = "" }) => {
  const reduced = useReducedMotion();
  const [turn, setTurn] = useState(START);

  const began = useRef<number | null>(null);
  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const step = (now: number) => {
      began.current ??= now;
      setTurn(START + (now - began.current) / 1000 / SECONDS_PER_YEAR);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  const body = keplerState(turn);
  return (
    <figure className={className}>
      <svg viewBox="-255 -165 380 330" className="h-auto max-h-[60vh] w-full" role="img" aria-label="A body on an elliptical orbit. It moves fast near the Sun and slowly far from it.">
        {[60, 120, 180].map((r) => (
          <circle key={r} r={r} fill="none" stroke="#A79869" strokeOpacity="0.6" strokeDasharray="1 6" />
        ))}
        <ellipse cx={-AU * ECCENTRICITY} rx={AU} ry={MINOR} fill="none" stroke="rgb(var(--link))" strokeWidth="1.5" />
        <line x2={body.x.toFixed(2)} y2={body.y.toFixed(2)} stroke="rgb(var(--accent))" strokeWidth="1.5" />
        <circle r="22" fill="none" stroke="#A79869" strokeWidth="0.8" strokeDasharray="1 3.2" />
        <circle r="14" fill="#E2C040" />
        <circle r="14" fill="none" stroke="#F1DA5B" />
        <circle cx={body.x.toFixed(2)} cy={body.y.toFixed(2)} r="7" fill="#F4EACD" stroke="rgb(var(--paper))" strokeWidth="2" />
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-4 font-mono text-sm text-muted">
        <span>
          Distance <span className="inline-block min-w-[7ch] text-accent">{body.distance.toFixed(2)} AU</span>
        </span>
        <span>
          Speed <span className="inline-block min-w-[9ch] text-accent">{body.speed.toFixed(1)} km/s</span>
        </span>
      </figcaption>
    </figure>
  );
};

export default OrbitStage;
