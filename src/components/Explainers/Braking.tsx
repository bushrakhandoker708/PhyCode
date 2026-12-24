import React, { useState } from "react";
import Frame, { BLUE, GOLD, GREEN, LINE, RED, Slide, Text, useClip, type ExplainerProps } from "./Frame";
import { BRAKING, REACTION, beforeBrakes, carAfter, metresPerSecond, stopTime, whileBraking } from "./ideas";

const button = "mt-3 min-h-[44px] rounded border border-action px-4 text-lg font-semibold disabled:opacity-60";
const metres = (x: number) => `${x.toFixed(0)} m`;
const Car: React.FC<{ x: number; y: number; lit?: boolean; color?: string }> = ({ x, y, lit, color = "rgb(var(--ink))" }) => (
  <g transform={`translate(${x - 58} ${y - 30})`}>
    <path d="M 2 22 V 13 L 12 11 L 20 2 H 40 L 48 11 L 58 14 V 22 Z" fill={color} />
    <circle cx={14} cy={23} r={6} fill="#111" stroke={color} strokeWidth={2} />
    <circle cx={46} cy={23} r={6} fill="#111" stroke={color} strokeWidth={2} />
    {lit && <rect x={-3} y={12} width={6} height={7} rx={2} fill="#ff5a3c" />}
  </g>
);

const React1 = () => {
  const [reaction, setReaction] = useState(1);
  const clip = useClip(reaction);
  const kmh = 50;
  const X = (m: number) => 80 + m * 17;
  const x = beforeBrakes(kmh, clip.t);
  return (
    <>
      <svg viewBox="0 0 640 150" className="w-full" role="img" aria-label={`With a reaction of ${reaction} seconds the car drives ${metres(beforeBrakes(kmh, reaction))} before the brakes work`}>
        <Text x={20} y={32} color={GOLD}>{metres(x)} driven, brakes not on yet</Text>
        <line x1={20} x2={620} y1={112} y2={112} stroke={LINE} strokeWidth={3} />
        <line x1={X(0)} x2={X(x)} y1={112} y2={112} stroke={GOLD} strokeWidth={10} />
        <Car x={X(x)} y={106} />
      </svg>
      <Slide label="Time to react" id="reaction" value={reaction} show={`${reaction.toFixed(1)} s`} min={0.5} max={2} step={0.1} onChange={(r) => (clip.end(), setReaction(r))} />
      <button type="button" className={button} onClick={clip.play} disabled={clip.playing} data-testid="explain-play">Watch the car</button>
    </>
  );
};
const Brake = () => {
  const [kmh, setKmh] = useState(30);
  const clip = useClip(metresPerSecond(kmh) / BRAKING);
  const X = (m: number) => 80 + m * 9;
  const x = carAfter(kmh, clip.t, 0);
  const lanes = [30, 60, 90];
  return (
    <>
      <svg viewBox="0 0 640 250" className="w-full" role="img" aria-label={`Braking from ${kmh} km/h takes ${metres(whileBraking(kmh))}`}>
        <Text x={20} y={30} color={RED}>brakes on: {metres(x)}</Text>
        <line x1={20} x2={620} y1={100} y2={100} stroke={LINE} strokeWidth={3} />
        <line x1={X(0)} x2={X(x)} y1={100} y2={100} stroke={RED} strokeWidth={10} />
        <Car x={X(x)} y={94} lit />
        {lanes.map((v, i) => (
          <g key={v} opacity={kmh >= v ? 1 : 0.2}>
            <rect x={X(0)} y={134 + i * 38} width={whileBraking(v) * 9} height={20} rx={3} fill={RED} />
            <Text x={X(whileBraking(v)) + 10} y={152 + i * 38}>{v} km/h: {metres(whileBraking(v))}</Text>
          </g>
        ))}
      </svg>
      <Slide label="Speed" id="speed" value={kmh} show={`${kmh} km/h`} min={10} max={90} step={10} onChange={(v) => (clip.end(), setKmh(v))} />
      <button type="button" className={button} onClick={clip.play} disabled={clip.playing} data-testid="explain-play">Watch it brake</button>
    </>
  );
};
const Latest = () => {
  const kmh = 60;
  const barrier = 100;
  const [wait, setWait] = useState(0);
  const v = metresPerSecond(kmh);
  const start = v * wait;
  const stop = start + beforeBrakes(kmh) + whileBraking(kmh);
  const crash = stop > barrier;
  const X = (m: number) => 70 + m * 5;
  // Until it stops or touches the barrier.
  const place = (t: number) => (t < wait ? v * t : start + carAfter(kmh, t - wait));
  let end = wait + stopTime(kmh);
  if (crash) {
    let [low, high] = [0, end];
    for (let i = 0; i < 30; i++) {
      const m = (low + high) / 2;
      if (place(m) < barrier) low = m;
      else high = m;
    }
    end = high;
  }
  const clip = useClip(end);
  const part = (from: number, to: number, color: string) => to > from && <line x1={X(from)} x2={X(Math.min(to, barrier))} y1={122} y2={122} stroke={color} strokeWidth={10} />;
  return (
    <>
      <svg viewBox="0 0 640 185" className="w-full" role="img" aria-label={crash ? "The car hits the barrier" : `The car stops ${metres(barrier - stop)} before the barrier`}>
        <Text x={20} y={34} color={crash ? RED : GREEN}>{clip.playing ? "…" : crash ? "Too late: it hits the barrier" : `Safe, with ${(barrier - stop).toFixed(1)} m to spare`}</Text>
        <line x1={12} x2={X(barrier)} y1={122} y2={122} stroke={LINE} strokeWidth={3} />
        {part(0, start, BLUE)}
        {part(start, start + beforeBrakes(kmh), GOLD)}
        {part(start + beforeBrakes(kmh), stop, RED)}
        <rect x={X(barrier)} y={62} width={12} height={74} fill={RED} />
        <Car x={X(Math.min(barrier, place(clip.t)))} y={116} lit={clip.t > wait + REACTION} color={crash && !clip.playing ? RED : undefined} />
        <Text x={20} y={172}><tspan fill={BLUE}>waiting</tspan><tspan dx={18} fill={GOLD}>reacting</tspan><tspan dx={18} fill={RED}>braking</tspan></Text>
      </svg>
      <Slide label="The driver decides after" id="wait" value={wait} show={`${wait.toFixed(1)} s`} min={0} max={5} step={0.1} onChange={(w) => (clip.end(), setWait(w))} />
      <button type="button" className={button} onClick={clip.play} disabled={clip.playing} data-testid="explain-play">Drive</button>
    </>
  );
};

const Braking: React.FC<ExplainerProps> = ({ onDone }) => (
  <Frame
    id="braking"
    onDone={onDone}
    steps={[
      { say: "The driver sees a barrier. Until the foot is on the brake, the car drives on at 50 km/h. Drag the time to react.", view: <React1 /> },
      { say: "Now the brakes work. Go from 30 to 60 km/h. The speed is twice as high. Is the red road twice as long?", view: <Brake /> },
      { say: "The road is 100 m long and the car drives at 60 km/h. How long can the driver wait and still stop in time? Find the last safe moment.", view: <Latest /> },
      { say: "Twice the speed: twice the road while reacting, but four times the road while braking. Both parts must fit in front of the barrier.", view: <Sum /> },
    ]}
  />
);
function Sum() {
  const [kmh, setKmh] = useState(40);
  const a = beforeBrakes(kmh);
  const b = whileBraking(kmh);
  return (
    <>
      <svg viewBox="0 0 640 105" className="w-full" role="img" aria-label={`${metres(a)} reacting and ${metres(b)} braking`}>
        <rect x={20} y={12} width={a * 6} height={34} fill={GOLD} />
        <rect x={20 + a * 6} y={12} width={b * 6} height={34} fill={RED} />
        <Text x={20} y={88}><tspan fill={GOLD}>{a.toFixed(1)} m</tspan> + <tspan fill={RED}>{b.toFixed(1)} m</tspan> = {(a + b).toFixed(1)} m</Text>
      </svg>
      <Slide label="Speed" id="speed" value={kmh} show={`${kmh} km/h`} min={10} max={100} step={10} onChange={setKmh} />
      <p className="text-base text-muted">Here the driver needs {REACTION} s to react and the car slows down by {BRAKING} m/s every second. A model for learning, not advice for real roads.</p>
    </>
  );
}
export default Braking;
