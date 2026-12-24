import React, { useEffect, useRef, useState } from "react";
import Frame, { BLUE, GOLD, Guess, LINE, Slide, Text, useSoft, type ExplainerProps } from "./Frame";

/** The square: as many tiles along each side as the speed. Its tiles are the energy. */
const Tiles: React.FC<{ v: number; x: number; y: number; size: number; color?: string }> = ({ v, x, y, size, color = GOLD }) => (
  <g>
    {Array.from({ length: v * v }, (_, k) => (
      <rect key={k} x={x + (k % v) * size} y={y - (Math.floor(k / v) + 1) * size} width={size - 2} height={size - 2} rx={3} fill={color} />
    ))}
  </g>
);
/** Rolls along the ground at its own speed, again and again. With less motion wanted, it stays and only its arrow changes. */
const Ball: React.FC<{ v: number; m?: number; y?: number }> = ({ v, m = 1, y = 262 }) => {
  const soft = useSoft(v);
  const [x, setX] = useState(60);
  const speed = useRef(v);
  speed.current = v;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      setX((at) => (at > 700 ? -60 : at + speed.current * 45 * dt));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
  const r = 12 + m * 5;
  const middle = y - r + 4;
  const turn = (x / r) * (180 / Math.PI);
  return (
    <g>
      <line x1={20} x2={620} y1={y + 6} y2={y + 6} stroke={LINE} strokeWidth={2} />
      <line x1={x + r} x2={x + r + soft * 16} y1={middle} y2={middle} stroke={BLUE} strokeWidth={5} />
      <path d={`M ${x + r + soft * 16} ${middle - 9} l 14 9 l -14 9 Z`} fill={BLUE} />
      <circle cx={x} cy={middle} r={r} fill={BLUE} />
      <line x1={x - r * 0.7} x2={x + r * 0.7} y1={middle} y2={middle} stroke="#33526b" strokeWidth={3} transform={`rotate(${turn} ${x} ${middle})`} />
    </g>
  );
};

const First = () => {
  const [v, setV] = useState(2);
  return (
    <>
      <svg viewBox="0 0 640 275" className="w-full" role="img" aria-label={`Speed ${v}, energy ${v * v} tiles`}>
        <Ball v={v} />
        <Tiles v={v} x={360} y={222} size={34} />
        <Text x={20} y={34}>speed {v}</Text>
        <Text x={20} y={74} color={GOLD}>energy {v * v}</Text>
      </svg>
      <Slide label="Speed" id="speed" value={v} show={String(v)} min={1} max={6} onChange={setV} />
    </>
  );
};
const Second = () => {
  const [v, setV] = useState(2);
  const [m, setM] = useState(1);
  return (
    <>
      <svg viewBox="0 0 640 275" className="w-full" role="img" aria-label={`Speed ${v}, mass ${m}, energy ${m * v * v} tiles`}>
        <Ball v={v} m={m} />
        {Array.from({ length: m }, (_, i) => <Tiles key={i} v={v} x={210 + i * (v * 24 + 10)} y={192} size={24} />)}
        <Text x={20} y={34}>{m} kg, speed {v}</Text>
        <Text x={20} y={74} color={GOLD}>energy {m * v * v}</Text>
      </svg>
      <Slide label="Mass" id="mass" value={m} show={`${m} kg`} min={1} max={4} onChange={setM} />
      <Slide label="Speed" id="speed" value={v} show={String(v)} min={1} max={4} onChange={setV} />
    </>
  );
};
const Third = () => {
  const [seen, setSeen] = useState(false);
  return (
    <>
      <svg viewBox="0 0 640 235" className="w-full" role="img" aria-label={seen ? "Speed 3 has 9 tiles, speed 6 has 36 tiles, four times as many" : "Speed 3 has 9 tiles. How many has speed 6?"}>
        <Tiles v={3} x={70} y={190} size={26} color={BLUE} />
        <Text x={109} y={226} anchor="middle">speed 3</Text>
        {seen ? [0, 1, 2, 3].map((i) => <Tiles key={i} v={3} x={360 + (i % 2) * 82} y={190 - Math.floor(i / 2) * 82} size={26} color={i % 3 ? GOLD : "#cf9f2c"} />) : <Text x={440} y={120} anchor="middle" color={GOLD}>?</Text>}
        <Text x={440} y={226} anchor="middle">speed 6</Text>
      </svg>
      <Guess options={["2 times", "3 times", "4 times"]} right={2} yes="Yes. The square is twice as wide and twice as high, so four of the small squares fit in it." no="Think of the square: it becomes wider, and higher too." onRight={() => setSeen(true)} />
    </>
  );
};

const Energy: React.FC<ExplainerProps> = ({ onDone }) => (
  <Frame
    id="energy"
    onDone={onDone}
    steps={[
      { say: "A moving thing carries energy. Drag the speed and count the gold tiles: they are the energy.", view: <First /> },
      { say: "Now make the ball heavier. Every extra kilogram adds one more square of the same size.", view: <Second /> },
      { say: "The speed doubles, from 3 to 6. How many times as much energy is that?", view: <Third /> },
      { say: <>In physics, the tiles are mass × speed × speed. The energy in joules is half of that number: <strong>½ × m × v²</strong>.</>, view: <Last /> },
    ]}
  />
);
function Last() {
  const [v, setV] = useState(10);
  const joules = 0.5 * 2 * v * v;
  const soft = useSoft(joules);
  return (
    <>
      <p className="text-2xl tabular-nums">½ × 2 kg × {v} m/s × {v} m/s = <strong className="text-link">{joules} J</strong></p>
      <div className="mt-4 h-8 rounded bg-surface"><div className="h-8 rounded" style={{ width: `${(soft / 400) * 100}%`, background: GOLD }} /></div>
      <Slide label="Speed of a 2 kg ball" id="speed" value={v} show={`${v} m/s`} min={0} max={20} onChange={setV} />
      <p className="text-base text-muted">Try 10, then 20.</p>
    </>
  );
}
export default Energy;
