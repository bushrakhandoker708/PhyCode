import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import type { BrakeRun } from "@/labs/brake";
import { stageCase, type Staged } from "@/labs/cases";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import type { Look } from "@/labs/three/world";
import BrakeFlat from "./BrakeFlat";
import Curves from "./Curves";
import Flat from "./Flat";
import { useSound } from "./useSound";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const FLAT = "phycode-scene-2d";
const NONE = { top: 12, right: 0, bottom: 12, left: 0 };
/** Room for the numbers beside the car while the picture stands still. */
const BESIDE = { ...NONE, left: 350 };
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const SMALL = "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded bg-surface px-3 text-base font-semibold text-ink hover:bg-elevated aria-pressed:text-link disabled:opacity-40";

export interface CaseProps {
  world: string;
  /** The arguments of the test, by the names in the function's signature. */
  inputs: Record<string, number>;
  /** What the student's function returned. */
  answer: unknown;
  expected: number;
  /** Opens at once, for a page that has a button of its own. */
  autoOpen?: boolean;
  /**
   * Fills its parent, which needs a height. With true, the picture takes about 70% and the numbers and the explanation stand
   * beside it. With "picture", the picture and its buttons take all of it, for a page with an explanation of its own.
   */
  fill?: boolean | "picture";
  /** False for a page that shows the comparison itself. */
  table?: boolean;
  /** Shown at the top of the column beside a filling picture. */
  side?: React.ReactNode;
}

/** From this width on, a filling player puts the numbers beside the picture. */
const BESIDE_FROM = 760;

/** Plays one test of a coding problem that was already checked, with the student's answer beside the right one. It judges nothing. */
const CaseWorld: React.FC<CaseProps> = ({ world, inputs, answer, expected, autoOpen = false, fill = false, table = true, side }) => {
  const [open, setOpen] = useState(autoOpen);
  // NaN and infinity become null in JSON, so the answer is written out.
  const key = JSON.stringify([world, inputs, String(answer), expected]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const staged = useMemo(() => stageCase(world, inputs, answer, expected), [key]);
  useEffect(() => setOpen(autoOpen), [key, autoOpen]);
  if (!staged) return null;
  const none = "cannot" in staged;
  const scene = none ? staged.right : staged;
  return (
    <div className={fill ? "flex h-full min-h-0 flex-col gap-3" : "space-y-3"}>
      {none && <p data-testid="case-cannot">{staged.cannot}</p>}
      {scene && !open && (
        <button type="button" className={none ? secondaryAction : primaryAction} onClick={() => setOpen(true)} data-testid="case-open">
          {none ? "Watch the right answer" : "Watch what your code does"}
        </button>
      )}
      {scene && open && <Player key={key} staged={scene} fill={fill} side={side} compare={table} />}
    </div>
  );
};

const Numbers: React.FC<{ items: [string, string][]; className: string; id?: string }> = ({ items, className, id = "case-numbers" }) => (
  <dl className={`flex flex-wrap gap-x-4 gap-y-1 ${className}`} data-testid={id}>
    {items.map(([name, value]) => (
      <div key={name}><dt className="text-xs text-muted">{name}</dt><dd className="whitespace-nowrap font-mono">{value}</dd></div>
    ))}
  </dl>
);

type View = "both" | "mine" | "right";
const Table: React.FC<{ table: NonNullable<Staged["table"]>; small?: boolean }> = ({ table, small }) => (
  <div className={small ? "text-sm" : "text-base"}>
    <p className="font-semibold">{table.title}</p>
    <p className={small ? "leading-snug" : ""}>{table.why}</p>
    <table className="mt-1 w-full">
      <thead><tr className="text-left text-muted"><th scope="col" className="font-normal"><span className="sr-only">Measure</span></th><th scope="col" className="pr-2 font-normal">Your code</th><th scope="col" className="font-normal text-link">Right answer</th></tr></thead>
      <tbody>
        {table.rows.map(({ name, yours, right }) => (
          <tr key={name} className="border-t border-line"><th scope="row" className="py-0.5 pr-2 text-left font-normal text-muted">{name}</th><td className="whitespace-nowrap pr-2 font-mono">{yours}</td><td className="whitespace-nowrap font-mono text-link">{right}</td></tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Player: React.FC<{ staged: Staged; fill: boolean | "picture"; compare: boolean; side?: React.ReactNode }> = ({ staged, fill, compare, side }) => {
  const { other } = staged;
  const table = compare ? staged.table : null;
  const [view, setView] = useState<View>(other ? "both" : "mine");
  // The right answer can also be watched alone, as the only car.
  const alone = view === "right" && other;
  const run = alone || staged.run;
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(staged.from);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [done, setDone] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [flat, setFlat] = useState(() => typeof window !== "undefined" && (localStorage.getItem(FLAT) === "yes" || !canDraw()));
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);
  useEffect(() => {
    if (!fill || !root.current) return;
    const watch = new ResizeObserver(([entry]) => setRoom(entry.contentRect.width));
    watch.observe(root.current);
    return () => watch.disconnect();
  }, [fill]);
  const only = fill === "picture";
  const beside = fill === true && room >= BESIDE_FROM;
  /** The picture takes the height that is left, instead of a fixed shape. */
  const tall = beside || only;
  const turn = useRef<{ straighten: () => void; nudge: (yaw: number, pitch: number, zoom?: number) => void } | null>(null);
  const sound = useSound(staged.id, clock, run);
  const { wake } = sound;
  // The press that opened this counts as leave to make sound.
  useEffect(() => wake(), [wake]);
  const look: Look = useMemo(
    () => ({ values: run.values, run, guess: staged.guess, pair: [null, null], goal: staged.goal, within: 0, before: [], open: done, arrows: false, camera: "auto", names: staged.names, other: view === "both" ? other : null }),
    [staged, run, other, done, view],
  );
  useEffect(() => {
    const off = [clock.listen((c) => (setTime(c.time), setPlaying(c.playing), setSlow(c.slow), setFrozen(c.frozen))), clock.onEnd(() => setDone(true))];
    setDone(false);
    clock.set(run.length, run.short);
    clock.seek(staged.from);
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock, run, staged]);
  // It starts by itself, once, when the world is open.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    const begin = () => ((started.current = true), clock.play(staged.from));
    if (flat) return begin();
    const element = box.current;
    if (!element) return;
    const see = () => {
      if (!element.querySelector('[data-ready="true"]')) return;
      watch.disconnect();
      begin();
    };
    const watch = new MutationObserver(see);
    watch.observe(element, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-ready"] });
    see();
    return () => watch.disconnect();
  }, [flat, clock, staged, run]);

  const pick = (next: View) => {
    if (next === view) return;
    setView(next);
    // Another car has another run, so it starts anew.
    if ((next === "right") !== (view === "right")) started.current = false;
  };
  const press = () => {
    wake();
    if (playing) return clock.pause();
    clock.play(time >= run.length ? staged.from : time);
  };
  // A step is a thirtieth of a second, and far less where things are too quick to see.
  const step = (way: number) => {
    const quick = run.short && time + way * 1e-6 >= run.short.from;
    clock.seek(Math.max(staged.from, time + way * (quick ? run.short!.rate / 30 : 1 / 30)));
  };
  const numbers: [string, string][] = [["Time", `${Math.max(0, time).toFixed(2)} s`], ...staged.read(run, time)];
  const wide = (box.current?.clientWidth ?? 0) > 620;
  const replaying = playing && !frozen && run.short && time >= run.short.from && time < (run.short.to ?? Infinity) && clock.replay;
  const picture = (
    <>
      <div ref={box} className={`night relative w-full overflow-hidden rounded-lg bg-paper ${tall ? "min-h-0 flex-1" : "aspect-[4/3] sm:aspect-video"}`}>
        {flat ? staged.id === "latest-brake" ? <BrakeFlat run={run as BrakeRun} other={look.other ?? null} time={time} gold={Boolean(alone)} /> : <Flat look={look} time={time} /> : <View3D id={staged.id} look={look} clock={clock} tell={TELL} insets={frozen && table && !alone && wide && !beside ? BESIDE : NONE} onFail={() => setFlat(true)} turn={turn} />}
        {replaying && <p className="absolute left-3 top-3 rounded bg-paper/80 px-2 py-1 text-sm">Again, slowed down {Math.round(1 / run.short!.rate)} times</p>}
        {!beside && <Numbers items={numbers} className="absolute right-2 top-2 max-w-[72%] justify-end rounded bg-paper/75 px-3 py-1.5 text-sm max-sm:hidden" />}
        {frozen && table && !alone && !beside && (
          <div className="absolute rounded bg-paper/90 p-3 max-sm:inset-x-2 max-sm:top-2 sm:bottom-3 sm:left-3 sm:w-[21rem]" data-testid="case-freeze">
            <div className="max-sm:hidden"><Table table={table} small /></div>
            <p className="text-sm sm:hidden">{table.why}</p>
          </div>
        )}
      </div>
      <input type="range" aria-label="Moment of the run" className="h-11 w-full cursor-pointer accent-link" min={staged.from} max={run.length} step={(run.length - staged.from) / 500 || 1} value={time} onChange={(event) => clock.seek(Number(event.target.value))} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${SMALL} min-w-[8.5rem]`} onClick={press} data-testid="case-play">
          {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          {playing ? "Pause" : time >= run.length ? "Play again" : "Play"}
        </button>
        <button type="button" className={SMALL} aria-label="One step back" disabled={time <= staged.from} onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" className={SMALL} aria-label="One step forward" disabled={time >= run.length} onClick={() => step(1)}><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" className={SMALL} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow motion</button>
        <button type="button" className={SMALL} onClick={() => setFlat(!flat)}>{flat ? "3D" : "2D"}</button>
        {sound.has && <button type="button" className={SMALL} aria-pressed={!sound.on} onClick={sound.toggle}>{sound.on ? "Mute" : "Sound on"}</button>}
        {other && (
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Which car to show">
          {([["both", "Both cars"], ["mine", "Only your code"], ["right", "Only the right answer"]] as const).map(([id, name]) => (
            <button key={id} type="button" className={SMALL} aria-pressed={view === id} onClick={() => pick(id)} data-testid={`case-${id}`}>{name}</button>
          ))}
        </div>
        )}
      </div>
    </>
  );
  const about = (
    <>
      {(done || clock.replay) && table && !alone && <div className={`rounded bg-surface ${beside ? "p-3" : "p-4"}`} data-testid="case-table"><Table table={table} small={beside} /></div>}
      {staged.id === "latest-brake" && (
        <details className="text-base">
          <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">Graphs</summary>
          <Curves run={run} other={look.other ?? null} time={time} until={(run as BrakeRun).touch?.t ?? run.length} />
        </details>
      )}
      <details className="text-base">
        <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">The sums behind it</summary>
        {staged.sums.map((line) => <p key={line} className="font-mono">{line}</p>)}
        {[...staged.note, staged.drawn].map((line) => <p key={line} className="mt-2 text-muted">{line}</p>)}
      </details>
      {staged.note.length > 0 && <p className="text-base text-muted">{staged.note[0]}</p>}
    </>
  );
  const tell = <p className="text-lg font-semibold" data-testid="case-tell">{staged.tell}</p>;
  // One tree for both shapes, so that a change of width does not open the world again.
  return (
    <div ref={root} data-testid="case-world" data-done={done} data-view={view} data-frozen={frozen} data-beside={beside} className={beside ? "flex min-h-0 flex-1 gap-4" : fill ? "min-h-0 flex-1 space-y-3 overflow-y-auto" : "space-y-3"}>
      {!beside && !only && tell}
      <div key="picture" className={beside ? "flex min-h-0 min-w-0 flex-[7] flex-col gap-2" : only ? "flex h-full min-h-[300px] flex-col gap-1" : "space-y-3"}>{picture}</div>
      <div key="about" className={beside ? "min-h-0 min-w-0 flex-[3] space-y-3 overflow-y-auto pr-1" : "space-y-3"}>
        {beside && tell}
        {fill && side}
        <Numbers items={numbers} className={beside ? "" : "sm:hidden"} id={beside ? "case-numbers" : "case-numbers-below"} />
        {about}
      </div>
    </div>
  );
};

export default CaseWorld;
