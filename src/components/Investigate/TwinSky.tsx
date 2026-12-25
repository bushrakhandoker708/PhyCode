import React, { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { skyChanges, skyTwin } from "@/investigate/whatif";
import { span, type Climb } from "@/mission/hunt";
import { OPTION, QUIET } from "./frame";

/** The ground lies at the same height in both pictures, however large the planet is. */
const [W, H, X, GROUND, UP] = [240, 250, 120, 188, 128];
/** On the screen the whole flight takes this long. */
const SECONDS = 6;
const whole = (x: number) => Math.round(x).toLocaleString("en");
/** One launch: its planet, a picture of it, and the way of the rocket. */
export interface SkySide {
  planet: { radius: number; colour?: string };
  picture?: string;
  climb: Climb;
}
type Side = SkySide;

/** One planet with one launch, up to the same moment as the other one. */
export const Sky: React.FC<{ side: Side; name: string; time: number; scale: number; gold?: boolean; id: string; back?: (time: string) => string; up?: string }> = ({ side, name, time, scale, gold, id, back = (x) => `Back after ${x}`, up = "km up" }) => {
  const c = side.climb;
  const R = side.planet.radius;
  const r = R * scale;
  const Y = GROUND + r;
  // The highest point is in the middle. A way without one leaves from the left.
  const site = c.bound ? Math.min(c.topTurn, 0.9) : 0.35;
  const spot = (km: number, turn: number) => [X + (R + km) * scale * Math.sin(turn - site), Y - (R + km) * scale * Math.cos(turn - site)] as const;
  const at = (t: number) => {
    const p = c.at(t);
    return spot(p.h, p.turn);
  };
  const end = c.bound ? Math.min(time, c.backTime) : time;
  // Closer together at both ends, where the way bends fastest.
  const path = end > 0 ? Array.from({ length: 90 }, (_, i) => at((end * (1 - Math.cos((Math.PI * i) / 89))) / 2)) : [];
  const [x, y] = at(end);
  const p = c.at(end);
  const down = c.bound && time >= c.backTime;
  const colour = gold ? "#e2b943" : "#f6efd8";
  return (
    <figure className="relative min-w-0 flex-1 overflow-hidden bg-cover bg-center" style={{ backgroundImage: "url(/labs/stars-small.webp)" }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full overflow-visible" role="img" aria-label={`${name}: ${c.bound ? `climbs to ${whole(c.top)} kilometres and falls back` : "escapes"}`}>
        <defs>
          <clipPath id={`disc-${id}`}><circle cx={X} cy={Y} r={r} /></clipPath>
          <radialGradient id={`light-${id}`} cx="0.32" cy="0.28" r="0.85"><stop offset="0.35" stopColor="#04060a" stopOpacity="0" /><stop offset="1" stopColor="#04060a" stopOpacity="0.88" /></radialGradient>
        </defs>
        <circle cx={X} cy={Y} r={r + 2.5} fill={side.picture?.includes("earth") ? "#7fb0e8" : side.planet.colour ?? "#c98a5c"} opacity="0.35" />
        {!side.picture && <circle cx={X} cy={Y} r={r} fill={side.planet.colour} />}
        {side.picture && <image href={side.picture} x={X - r * 2.2} y={Y - r} width={r * 4} height={r * 2} preserveAspectRatio="none" clipPath={`url(#disc-${id})`} />}
        <circle cx={X} cy={Y} r={r} fill={`url(#light-${id})`} />
        {path.length > 0 && <path d={path.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join("")} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" />}
        <circle cx={x} cy={y} r="3.6" fill={down ? "#ef8468" : "#fff"} stroke={colour} strokeWidth="1.5" />
      </svg>
      <figcaption className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#04060a] to-transparent px-3 pb-6 pt-2 text-lg leading-tight"><strong className={gold ? "text-link" : ""}>{name}</strong><span className="block font-mono text-base">{down ? <span className="text-[#ffa58e]">{back(span(c.backTime))}</span> : `${whole(p.h)} ${up}`}</span></figcaption>
    </figure>
  );
};

/** One clock and one scale for both skies. A new key starts the clock again. */
export function useSkies(mine: Side, other: Side, key: string, calm: boolean) {
  const [k, setK] = useState(0);
  const sides = [mine, other];
  const R = Math.max(...sides.map((s) => s.planet.radius));
  // Kilometres that fit above the ground. A longer way leaves the picture.
  const high = Math.min(5 * R, Math.max(...sides.map((s) => (Number.isFinite(s.climb.top) ? s.climb.top : 5 * R))));
  const scale = Math.min(300 / R, UP / high, ...sides.filter((s) => s.climb.bound).map((s) => 100 / (s.planet.radius * Math.sin(Math.min(Math.PI / 2, s.climb.topTurn)) + 1)));
  // Until both are back. One that never comes back is watched until it is far away.
  const long = Math.max(...sides.map((s) => (s.climb.bound ? s.climb.backTime : (high * 1.6) / Math.max(1, s.climb.left + 1))));
  const total = Math.min(long, 12 * Math.min(...sides.map((s) => (s.climb.bound ? s.climb.backTime : Infinity)), long));
  const frame = useRef(0);
  useEffect(() => {
    if (calm) return setK(1);
    const from = performance.now();
    const step = (now: number) => {
      const next = Math.min(1, (now - from) / (SECONDS * 1000));
      setK(next);
      if (next < 1) frame.current = requestAnimationFrame(step);
    };
    setK(0);
    frame.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame.current);
  }, [key, calm]);
  const time = total * k * k;
  return { k, time, scale };
}

/** The learner's launch beside the same launch with one thing changed. Both start together and run on the same clock. */
const TwinSky: React.FC<{ v: number; over: boolean; room: number; calm: boolean; close: () => void }> = ({ v, over, room, calm, close }) => {
  const [id, setId] = useState("half");
  const [round, setRound] = useState(0);
  const twin = useMemo(() => skyTwin(v, id), [v, id]);
  const { k, time, scale } = useSkies(twin.mine, twin.other, `${id} ${v} ${round}`, calm);
  const say = (s: Side) => (s.climb.bound ? `climbs to ${whole(s.climb.top)} km and falls back` : `escapes, and keeps ${s.climb.left.toFixed(1)} km/s`);
  return (
    <section className="absolute inset-0 z-20 flex flex-col bg-[#04060a]" aria-label="What if?" data-testid="twin" style={{ paddingTop: room }}>
      <div className="flex min-h-0 flex-1 gap-1">
        <Sky side={twin.mine} name="Your launch" time={time} scale={scale} id="mine" />
        <Sky side={twin.other} name={twin.change.name} time={time} scale={scale} gold id="other" />
      </div>
      <div className="space-y-2 px-4 pb-3 pt-3 sm:px-8 lg:pr-28">
        <p className="text-lg font-semibold text-link sm:text-xl">{v.toFixed(2)} km/s. What if …</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Change one thing">{skyChanges(over).map((c) => <button key={c.id} type="button" className={`${OPTION} !min-h-[44px] !py-1 ${id === c.id ? "!border-link text-link" : ""}`} aria-pressed={id === c.id} onClick={() => setId(c.id)} data-testid={`twin-${c.id}`}>{c.ask}</button>)}</div>
        <p className="min-h-[3.4rem] max-w-4xl text-lg leading-snug" role="status" data-testid="twin-says">{k >= 1 ? <>Your launch {say(twin.mine)}. {twin.change.name}: the rocket {say(twin.other)}. {twin.change.why}</> : "Both started at the same moment."}</p>
        <div className="flex flex-wrap items-center gap-3 max-sm:pr-14">
          <button type="button" className={secondaryAction} onClick={close} data-testid="twin-close">Back to my launches</button>
          <button type="button" className={QUIET} onClick={() => setRound(round + 1)} data-testid="twin-again">Replay both</button>
          {!over && <span className="text-base text-muted">This costs no launch.</span>}
        </div>
      </div>
    </section>
  );
};
export default TwinSky;
