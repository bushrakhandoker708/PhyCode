import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { measure, type Way } from "@/labs/circuit";
import { canDraw } from "@/labs/draw";
import { useCompanion } from "./useCompanion";

const BenchView = dynamic(() => import("./BenchView"), { ssr: false });
const CHIP = "min-h-[44px] rounded border border-line px-3 font-semibold text-muted hover:text-link aria-pressed:border-link aria-pressed:bg-elevated aria-pressed:text-link";
const NAMES: Record<Way, string> = { one: "One lamp", row: "Two in a row", side: "Two side by side" };
const three = (x: number) => String(Number(x.toPrecision(3)));
/** Three ways to put the two readings together. The student sees which one gives the same number every time. */
const WAYS = [
  { id: "add", name: "V + I", of: (v: number, i: number) => v + i },
  { id: "times", name: "V × I", of: (v: number, i: number) => v * i },
  { id: "share", name: "V ÷ I", of: (v: number, i: number) => v / i },
];
const BETS = [1.2, 0.6, 0.3];
interface Reading { way: Way; cells: number }

/** The circuit as a drawing, for devices without 3D and for everybody who prefers it. */
const Drawing: React.FC<{ way: Way; cells: number; on: boolean }> = ({ way, cells, on }) => {
  const m = measure(way, cells);
  const glow = on ? Math.sqrt(m.lampWatts / 8.1) : 0;
  const lamp = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <circle cx={x} cy={y} r={34} fill="#ffb347" opacity={glow * 0.35} />
      <circle cx={x} cy={y} r={20} fill="#12140f" stroke="#ede6cf" strokeWidth={3} />
      <path d={`M${x - 14} ${y - 14}L${x + 14} ${y + 14}M${x - 14} ${y + 14}L${x + 14} ${y - 14}`} stroke={on ? "#ffc96b" : "#ede6cf"} strokeWidth={3} />
    </g>
  );
  const line = { fill: "none", stroke: "#e2b943", strokeWidth: 3 };
  return (
    <svg viewBox="0 0 600 340" className="absolute inset-0 h-full w-full p-4" role="img" aria-label={`${NAMES[way]}, ${m.volts} volts, ${on ? `${m.amps.toFixed(2)} amperes` : "switched off"}`} data-testid="drawing">
      <path d="M90 150V70H190M250 70H510V150M90 190V280H250M350 280H510V190" {...line} />
      <path d={on ? "M190 70H250" : "M190 70L244 42"} {...line} />
      <path d="M66 150H114M78 190H102" stroke="#ede6cf" strokeWidth={5} />
      {way === "side" ? <><path d="M510 150H460V190H510M510 150H560V190H510" {...line} />{lamp(460, 170)}{lamp(560, 170)}</> : <><path d="M510 150V190" {...line} />{lamp(510, 170)}{way === "row" && lamp(380, 70)}</>}
      <circle cx={300} cy={280} r={48} fill="#12140f" stroke="#ede6cf" strokeWidth={3} />
      <text x={300} y={288} textAnchor="middle" fontSize={24} fontFamily="monospace" fill="#ede6cf">{(on ? m.amps : 0).toFixed(2)} A</text>
      <text x={124} y={178} fontSize={22} fontFamily="monospace" fill="#ede6cf">{m.volts} V</text>
    </svg>
  );
};

/** Voltage and current: the students read the meter, find V = I R in their own readings, and use it on two lamps. */
export default function ElectricLab() {
  const [way, setWay] = useState<Way>("one");
  const [cells, setCells] = useState(2);
  const [on, setOn] = useState(false);
  const [readings, setReadings] = useState<Reading[]>([]);
  const [tried, setTried] = useState<string | null>(null);
  const [bet, setBet] = useState<number | null>(null);
  const [able, setAble] = useState(true);
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    if (!canDraw()) setAble(false), setFlat(true);
  }, []);
  // A reading counts when the hand has let go of the slider for a moment.
  useEffect(() => {
    if (!on) return;
    const wait = setTimeout(() => setReadings((all) => [...all.filter((r) => r.way !== way || r.cells !== cells), { way, cells }]), 500);
    return () => clearTimeout(wait);
  }, [on, way, cells]);
  const m = measure(way, cells);
  const found = tried === "share";
  const here = readings.filter((r) => r.way === way).slice(-3).sort((a, b) => a.cells - b.cells);
  const picked = WAYS.find((w) => w.id === tried);
  const seen = (w: Way) => readings.some((r) => r.way === w);
  const phi = useCompanion(!flat, on ? "focused" : found ? "ready" : "curious");
  const guess = useCallback((amps: number) => (setBet(amps), setWay("row"), setCells(4), setOn(true)), []);
  const rowRight = bet !== null && Math.abs(bet - measure("row", 4).amps) < 1e-9;
  return (
    <>
      <section className="night grid lg:h-[calc(100svh-5rem)] lg:min-h-[600px] lg:grid-cols-[minmax(22rem,30rem)_1fr]" aria-label="Electricity" data-testid="electric-lab">
        <div className="relative h-[34svh] min-h-[240px] overflow-hidden bg-paper max-lg:top-[81px] max-lg:z-10 max-lg:[@media(min-height:600px)]:sticky lg:order-2 lg:h-auto">
          {flat ? <Drawing way={way} cells={cells} on={on} /> : <BenchView way={way} cells={cells} on={on} phi={phi} onFail={() => (setAble(false), setFlat(true))} />}
        </div>
        <div className="overflow-y-auto bg-paper p-5 pb-8 text-lg leading-snug max-lg:[&_a]:scroll-mt-[calc(34svh+100px)] max-lg:[&_button]:scroll-mt-[calc(34svh+100px)] max-lg:[&_input]:scroll-mt-[calc(34svh+100px)] lg:p-6">
          <Link href="/experiment" className="inline-flex min-h-[44px] items-center text-muted hover:text-link">← All experiments</Link>
          <h1 className="text-4xl leading-tight">What makes a lamp bright?</h1>
          <p className="mt-2">The battery pushes, and the current flows. Read the meter and find their rule.</p>
          {found && (
            <div role="group" aria-label="Circuit" className="mt-3 flex flex-wrap gap-2" data-testid="ways">
              {(bet === null ? (["one"] as Way[]) : (["one", "row", "side"] as Way[])).map((w) => <button key={w} type="button" className={CHIP} aria-pressed={way === w} onClick={() => setWay(w)} data-testid={`circuit-${w}`}>{NAMES[w]}</button>)}
            </div>
          )}
          <label className="mt-4 block" htmlFor="cells">Battery: <output className="font-mono text-link">{m.volts} V</output> <span className="text-muted">({cells} {cells === 1 ? "cell" : "cells"} of 1.5 V)</span></label>
          <input id="cells" type="range" min={1} max={6} step={1} value={cells} onChange={(e) => setCells(Number(e.target.value))} aria-valuetext={`${m.volts} volts`} className="h-11 w-full cursor-pointer accent-link" data-testid="cells" />
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button type="button" className={`${primaryAction} min-w-[9rem]`} onClick={() => setOn(!on)} data-testid="switch">{on ? "Switch off" : "Switch on"}</button>
            <p role="status" data-testid="amps">Current: <strong className="font-mono text-link">{(on ? m.amps : 0).toFixed(2)} A</strong></p>
          </div>
          {here.length > 0 && (
            <table className="mt-4 w-full text-left" data-testid="readings">
              <thead><tr className="text-base text-muted"><th className="font-normal">Voltage V</th><th className="font-normal">Current I</th>{picked && <th className="font-normal">{picked.name}</th>}</tr></thead>
              <tbody>
                {here.map((r) => {
                  const x = measure(r.way, r.cells);
                  return <tr key={r.cells} className="border-t border-line font-mono"><td className="py-1.5">{three(x.volts)} V</td><td>{x.amps.toFixed(2)} A</td>{picked && <td className={found ? "font-semibold text-link" : ""} data-testid="same">{three(picked.of(x.volts, x.amps))}</td>}</tr>;
                })}
              </tbody>
            </table>
          )}
          <div className="mt-4" role="status" data-testid="phi-asks">
            {readings.length === 0 ? null
              : !found && here.length < 2 ? <p><strong className="text-link">Phi:</strong> One reading shows no rule yet. Move the battery slider.</p>
              : !found ? (
                <>
                  <p>{picked ? "These numbers change. Try another way." : <><strong className="text-link">Phi:</strong> Both numbers changed. What stays the same?</>}</p>
                  <div className="mt-2 flex flex-wrap gap-2">{WAYS.map((w) => <button key={w.id} type="button" className={`${CHIP} font-mono`} aria-pressed={tried === w.id} onClick={() => setTried(w.id)} data-testid={`way-${w.id}`}>{w.name}</button>)}</div>
                </>
              ) : bet === null ? (
                <>
                  <p>V ÷ I is always 10. This number is the <strong>resistance</strong> of the lamp: R = 10 Ω. You found the rule:</p>
                  <p className="my-2 font-mono text-2xl text-link">V = I × R</p>
                  <p><strong className="text-link">Phi:</strong> Now use it. A second lamp joins in a row, and the battery has 6 V. What will the meter show?</p>
                  <div className="mt-2 flex flex-wrap gap-2">{BETS.map((a) => <button key={a} type="button" className={`${CHIP} font-mono`} onClick={() => guess(a)} data-testid={`bet-${a}`}>{a.toFixed(2)} A</button>)}</div>
                </>
              ) : !seen("side") ? (
                <>
                  <p><strong className={rowRight ? "text-success" : ""}>{rowRight ? "As you predicted: 0.30 A." : `You predicted ${bet.toFixed(2)} A. The meter shows 0.30 A.`}</strong> In a row the current goes through both lamps, so R = 10 + 10 = 20 Ω, and I = 6 ÷ 20.</p>
                  <p className="mt-2"><strong className="text-link">Phi:</strong> And side by side? Will the battery give more current or less? Try it.</p>
                </>
              ) : <p data-testid="both"><strong className="text-link">In a row 20 Ω, side by side 5 Ω.</strong> Side by side the current has two ways, so more of it flows. Each lamp gets the whole voltage and shines as if it were alone.</p>}
          </div>
          {able && (
            <details className="group mt-4 border-t border-line" data-testid="more">
              <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 text-muted hover:text-link"><span aria-hidden="true" className="text-xl leading-none group-open:hidden">+</span><span aria-hidden="true" className="hidden text-xl leading-none group-open:inline">−</span>More controls</summary>
              <button type="button" className={CHIP} aria-pressed={flat} onClick={() => setFlat(!flat)} data-testid="flat-button">Circuit diagram</button>
            </details>
          )}
        </div>
      </section>
      <div className="grid gap-x-14 gap-y-12 px-5 pb-20 pt-12 text-lg leading-relaxed sm:px-10 lg:grid-cols-2 xl:px-14">
        <section aria-labelledby="physics" className="min-w-0 max-w-prose">
          <h2 id="physics" className="text-4xl">The physics</h2>
          <p className="mt-4">The voltage V is the push of the battery. The current I is how much charge flows past in a second. The resistance R says how hard the way is.</p>
          <p className="mt-4 rounded bg-paper p-4 font-mono">V = I × R &nbsp;&nbsp; P = V × I</p>
          <p className="mt-3">P is the power of a lamp in watts. Twice the voltage gives twice the current, so four times the power.</p>
          <h3 className="mt-7 text-2xl">What is simplified here</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-6">
            <li>The wire in these lamps keeps its 10 Ω. In a common lamp with a tungsten wire, the resistance grows a lot when it gets hot.</li>
            <li>The battery, the cables and the meter have no resistance of their own.</li>
            <li>The golden beads show the direction of the current from plus to minus. The electrons in a wire move the other way, and very slowly.</li>
            <li>How bright a lamp looks is drawn. Its power is calculated.</li>
          </ul>
        </section>
        <section aria-labelledby="code" className="min-w-0 max-w-prose">
          <h2 id="code" className="text-4xl">The algorithm</h2>
          <p className="mt-4">A circuit can hold smaller circuits. A function that calls itself finds the resistance of all of them.</p>
          <pre className="mt-4 overflow-x-auto rounded bg-paper p-4 font-mono text-base leading-relaxed">{`def resistance(part):
    if isinstance(part, (int, float)):
        return part
    kind, parts = part
    values = [resistance(p) for p in parts]
    if kind == "row":
        return sum(values)
    return 1 / sum(1 / r for r in values)

resistance(("row", [10, ("side", [10, 10])]))   # 15.0`}</pre>
          <p className="mt-4">In a row the resistances add up. Side by side the currents add up, and that is why the function adds 1 / r there.</p>
        </section>
      </div>
    </>
  );
}
