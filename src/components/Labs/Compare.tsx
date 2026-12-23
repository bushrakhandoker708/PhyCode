import { X } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { Clock } from "@/labs/clock";
import { answer, askOf, change, momentumRow, nameOf, pairOf, rowsOf, sameMomentum, together } from "@/labs/compare";
import { CRUSH_FORCE, type Run } from "@/labs/physics";
import type { Look } from "@/labs/three/world";
import type { Env } from "@/learn/expr";
import Flat from "./Flat";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
const PLAIN = "min-h-[44px] rounded bg-elevated px-4 font-semibold hover:text-link aria-pressed:text-link";

/** One of the two carts: its picture, driven by the shared clock. */
const Side: React.FC<{ run: Run; clock: Clock; time: number; flat: boolean; onFail: () => void }> = ({ run, clock, time, flat, onFail }) => {
  const turn = useRef(null);
  const look: Look = useMemo(() => ({ values: run.values, run, guess: null, pair: [null, null], goal: null, within: 12, before: [], open: true, arrows: false, camera: "auto" }), [run]);
  return (
    <div className="relative h-[24svh] min-h-[150px] overflow-hidden rounded bg-paper md:h-[36svh]">
      {flat ? <Flat look={look} time={time} /> : <View3D id={run.id} look={look} clock={clock} tell={TELL} insets={NONE} onFail={onFail} turn={turn} />}
    </div>
  );
};

/** Two carts at the same moment, their numbers, and the question that leads to momentum. */
const Compare: React.FC<{ list: Env[]; first: [number, number]; flat: boolean; onClose: () => void }> = ({ list, first, flat: plain, onClose }) => {
  const [pick, setPick] = useState(first);
  const [flat, setFlat] = useState(plain);
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [said, setSaid] = useState<boolean | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const [a, b] = useMemo(() => pairOf(list[pick[0]], list[pick[1]]), [list, pick]);
  const both = useMemo(() => together(a, b), [a, b]);
  useEffect(() => clock.listen((c) => (setTime(c.time), setPlaying(c.playing), setSlow(c.slow))), [clock]);
  useEffect(() => () => clock.dispose(), [clock]);
  useEffect(() => (clock.set(both.length, both.short), setSaid(null)), [clock, both]);
  useEffect(() => head.current?.focus(), []);
  const right = said !== null && said === sameMomentum(a, b);
  const rows = [...rowsOf(a, b), ...(said === null ? [] : [momentumRow(a, b)])];
  const rate = Math.round(1 / both.short.rate);
  return (
    <div className="absolute inset-0 z-40 select-text overflow-y-auto bg-surface p-4 sm:p-6" role="dialog" aria-modal="true" aria-labelledby="compare" onKeyDown={(event) => event.key === "Escape" && onClose()} data-testid="compare">
      <div className="flex items-start justify-between gap-4">
        <h2 id="compare" ref={head} tabIndex={-1} className="text-3xl outline-none sm:text-4xl">Two carts, one moment</h2>
        <button type="button" onClick={onClose} className={`${PLAIN} inline-flex shrink-0 items-center gap-1.5`}><X className="h-5 w-5" aria-hidden="true" />Close</button>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {[a, b].map((run, i) => (
          <div key={i}>
            <label className="mb-1 flex items-center gap-2">
              <span className="text-muted">{i ? "Second" : "First"}</span>
              <select className="min-h-[44px] min-w-0 flex-1 rounded border border-line bg-paper px-3 text-lg text-ink" value={pick[i]} onChange={(event) => setPick(i ? [pick[0], Number(event.target.value)] : [Number(event.target.value), pick[1]])} data-testid={`compare-${i}`}>
                {list.map((c, at) => <option key={at} value={at} disabled={at === pick[1 - i]}>{nameOf(c)}</option>)}
              </select>
            </label>
            <Side run={run} clock={clock} time={time} flat={flat} onFail={() => setFlat(true)} />
          </div>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" className={`${primaryAction} max-sm:px-4 sm:min-w-[8rem]`} onClick={() => (playing ? clock.pause() : clock.play())} data-testid="compare-play">{playing ? "Pause" : time >= both.length ? "Watch again" : "Play both"}</button>
        <input type="range" aria-label="Moment of both runs" min={0} max={both.length} step={both.length / 500} value={time} onChange={(event) => clock.seek(Number(event.target.value))} className="h-11 min-w-[6rem] flex-1 cursor-pointer accent-link" />
        <button type="button" className={PLAIN} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow<span className="max-sm:hidden"> motion</span></button>
        <span className="w-full text-muted empty:hidden sm:w-auto" role="status">{playing && time >= both.short.from && (clock.replay || !both.short.again) ? `Slowed down ${rate} times` : ""}</span>
      </div>
      <div className="mt-4 grid gap-x-10 gap-y-5 pb-20 md:grid-cols-2 md:pb-4">
        <table className="w-full self-start text-lg" data-testid="compare-table">
          <thead className="sr-only"><tr><th>Measured</th><th>First</th><th>Second</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} className="border-b border-line">
                <th scope="row" className="py-1.5 text-left font-normal text-muted">{r.name}</th>
                <td className="py-1.5 text-right font-mono">{r.a}</td>
                <td className={`py-1.5 text-right font-mono ${r.a === r.b ? "" : "text-link"}`}>{r.b}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="text-lg md:pr-16">
          <p data-testid="compare-change">{change(a, b)}</p>
          <p className="mt-4 font-heading text-2xl leading-snug">{askOf(a, b)}</p>
          {said === null ? (
            <div className="mt-3 flex gap-3">
              {[true, false].map((yes) => <button key={String(yes)} type="button" className={PLAIN} onClick={() => setSaid(yes)}>{yes ? "Yes, the same" : "No, different"}</button>)}
            </div>
          ) : (
            <div className="mt-3" role="status" data-testid="compare-answer">
              <p><strong className={right ? "text-success" : ""}>{right ? "Right." : "Not quite."}</strong> {answer(a, b)}</p>
              <Link href="/experiment/momentum" className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">See what momentum does when two balls meet →</Link>
            </div>
          )}
          <p className="mt-4 text-base text-muted">The absorber pushes back with a steady {CRUSH_FORCE.toLocaleString("en")} N in this model. A real crash does not push steadily.</p>
        </div>
      </div>
    </div>
  );
};
export default Compare;
