import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { CIRCLE_SPEED, launch, LAUNCH, RADIUS_KM, stateAt } from "@/lib/saturn";

// The picture (art/sunflower.py, "saturn") is seen from 24° above the rings and leans by 13°. The paths use the same view.
const OPENING = Math.sin((24 * Math.PI) / 180);
const LEAN = (13 * Math.PI) / 180;
const UNIT = 100; // drawing units for one radius of Saturn
const HOURS_PER_SECOND = 1.5;
const MIN = 15.1; // any slower and the path would touch the rings
const MAX = 17.1;

function place(x: number, y: number): [number, number] {
  const up = y * OPENING;
  return [UNIT * (x * Math.cos(LEAN) - up * Math.sin(LEAN)), -UNIT * (x * Math.sin(LEAN) + up * Math.cos(LEAN))];
}

const trace = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
const turnOf = (count: number) => Array.from({ length: count + 1 }, (_, i) => i / count);
const circle = (r: number) => trace(turnOf(120).map((t) => place(r * Math.sin(2 * Math.PI * t), -r * Math.cos(2 * Math.PI * t))));
const REFERENCE = circle(LAUNCH);
const km = (radii: number) => (Math.round((radii * RADIUS_KM) / 100) * 100).toLocaleString("en-GB");

// Faint stars at fixed places, away from the planet.
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: ((i * 173.3) % 676) - 338, y: ((i * 97.7) % 400) - 215, r: 0.5 + ((i * 7) % 5) * 0.16 })).filter(({ x, y }) => Math.hypot(x / 250, y / 130) > 1);

/** Saturn to scale, with a satellite on a real Kepler path. The reader sets the launch speed and sees where it leads. */
const OrbitStage: React.FC<{ className?: string }> = ({ className = "" }) => {
  const reduced = useReducedMotion();
  const id = useId();
  const figure = useRef<HTMLElement>(null);
  const [speed, setSpeed] = useState(16.6);
  const [turn, setTurn] = useState(0.17);
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false); // someone who asked for less motion can still press Play
  const moving = !paused && (!reduced || started);

  const path = useMemo(() => launch(speed), [speed]);
  const line = useMemo(() => trace(turnOf(160).map((t) => { const { x, y } = stateAt(path, t); return place(x, y); })), [path]);

  useEffect(() => {
    const element = figure.current;
    if (!moving || !element) return;
    let frame = 0;
    let last = 0;
    const step = (now: number) => {
      const seconds = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      setTurn((before) => (before + (seconds * HOURS_PER_SECOND) / path.hours) % 1);
      frame = requestAnimationFrame(step);
    };
    // Nothing moves while the figure is off the screen.
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (entry.isIntersecting) frame = requestAnimationFrame(step);
    });
    watcher.observe(element);
    return () => {
      watcher.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [moving, path.hours]);

  const now = stateAt(path, turn);
  const [x, y] = place(now.x, now.y);
  const ahead = stateAt(path, turn + 0.002);
  const [ax, ay] = place(ahead.x, ahead.y);
  const size = Math.hypot(ax - x, ay - y) || 1;
  const arrow = 3.4 * now.speed;
  const [tx, ty] = [x + ((ax - x) / size) * (arrow + 16), y + ((ay - y) / size) * (arrow + 16)];
  const [lx, ly] = place(0, -LAUNCH);
  const ticks = [1, 2, 3, 4].filter((r) => r < now.distance).map((r) => place((now.x * r) / now.distance, (now.y * r) / now.distance));

  const story =
    speed === CIRCLE_SPEED
      ? "This speed gives a circle."
      : path.faster
        ? `Faster than a circle needs, so it climbs to ${km(path.other)} km.`
        : `Slower than a circle needs, so it falls to ${km(path.other)} km.`;

  return (
    <figure ref={figure} className={`relative ${className}`} data-testid="orbit-stage">
      {/* Space is a soft shadow on the wall, not a black box. */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-12 left-1/2 aspect-[4/3] w-[112%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(16_13_4/0.94),rgb(16_13_4/0.72)_52%,transparent)]" />
      <svg viewBox="-338 -215 676 400" className="relative h-auto w-full overflow-visible" role="img" aria-label="Saturn with its rings, lit from the upper right. A satellite follows an elliptical path outside the rings. It is fast near the planet and slow far from it.">
        {STARS.map((star, i) => (
          <circle key={i} cx={star.x.toFixed(1)} cy={star.y.toFixed(1)} r={star.r.toFixed(2)} fill="#F4EACD" opacity={i % 4 ? 0.35 : 0.7} />
        ))}
        <image href="/art/saturn.webp" x={-2.5 * UNIT} y={-1.5 * UNIT} width={5 * UNIT} height={3 * UNIT} />
        <path d={REFERENCE} fill="none" stroke="#CCC29F" strokeOpacity="0.75" strokeWidth="1.2" strokeDasharray="2 7" strokeLinecap="round" />
        <path d={line} fill="none" stroke="#E2C040" strokeWidth="1.8" data-testid="orbit-path" />

        <path d={`M0 0L${x.toFixed(1)} ${y.toFixed(1)}`} stroke="#BEC892" strokeWidth="1.3" />
        {ticks.map(([a, b], i) => (
          <circle key={i} cx={a.toFixed(1)} cy={b.toFixed(1)} r="2.6" fill="#151105" stroke="#BEC892" strokeWidth="1.3" />
        ))}
        <path d={`M${x.toFixed(1)} ${y.toFixed(1)}L${tx.toFixed(1)} ${ty.toFixed(1)}`} stroke="#F4A684" strokeWidth="2" markerEnd={`url(#${id}-tip)`} />
        <marker id={`${id}-tip`} viewBox="0 0 8 8" refX="5" refY="4" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0L8 4L0 8z" fill="#F4A684" />
        </marker>
        <path d={`M${lx - 7} ${ly}h14M${lx} ${ly - 7}v14`} stroke="#F4EACD" strokeWidth="1.3" />
        <image href="/art/probe.webp" x={(x - 35).toFixed(1)} y={(y - 35).toFixed(1)} width="70" height="70" />

        <g className="max-md:hidden" fontSize="14" fill="#CCC29F" stroke="none">
          <path d="M-196 80L-226 138H-238" fill="none" stroke="#A79869" strokeWidth="1" />
          <text x="-244" y="143" textAnchor="end" className="font-heading" fontSize="18" fontStyle="italic" fill="#F4EACD">Cassini division</text>
          <path d="M205 -82L236 -176H246" fill="none" stroke="#A79869" strokeWidth="1" />
          <text x="252" y="-179" className="font-heading" fontSize="18" fontStyle="italic" fill="#F4EACD">ring edge</text>
          <text x="252" y="-163" className="font-mono" fontSize="12">136,775 km</text>
          <text x={lx + 12} y={ly + 20} className="font-heading" fontSize="18" fontStyle="italic" fill="#F4EACD">launch</text>
        </g>
      </svg>

      <figcaption className="relative mt-3">
        <dl className="grid grid-cols-3 gap-x-4 border-y border-line py-3">
          {[
            ["Distance", `${km(now.distance)} km`, "#BEC892"],
            ["Speed", `${now.speed.toFixed(1)} km/s`, "#F4A684"],
            ["One orbit", `${path.hours.toFixed(1)} hours`, "#E2C040"],
          ].map(([name, value, colour]) => (
            <div key={name}>
              <dt className="flex items-center gap-2 text-sm text-muted">
                <span aria-hidden="true" className="h-0.5 w-4" style={{ background: colour }} />
                {name}
              </dt>
              <dd className="mt-0.5 whitespace-nowrap font-mono text-[clamp(0.85rem,3.6vw,1.15rem)] text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            className={`${secondaryAction} min-w-[6rem]`}
            onClick={() => {
              setStarted(true);
              setPaused(moving);
            }}
          >
            {moving ? "Pause" : "Play"}
          </button>
          <div className="min-w-[14rem] flex-1">
            <label htmlFor={`${id}-speed`} className="flex justify-between text-sm">
              Launch speed <output className="font-mono">{speed.toFixed(1)} km/s</output>
            </label>
            <input
              id={`${id}-speed`}
              type="range"
              min={MIN}
              max={MAX}
              step="0.1"
              value={speed}
              className="mt-1 block h-8 w-full accent-[#E2C040]"
              onChange={(event) => {
                setSpeed(Number(event.target.value));
                setTurn(0); // a new launch
              }}
            />
          </div>
        </div>
        <p className="mt-2 max-sm:min-h-[4.5rem]" data-testid="orbit-story">
          {story} <span className="text-muted">The dotted line is the circle.</span>
        </p>
        <p className="mt-1 text-sm text-muted">Saturn and its rings are to scale. The satellite is drawn larger.</p>
      </figcaption>
    </figure>
  );
};

export default OrbitStage;
