import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import dynamic from "next/dynamic";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import type { BrakeRun } from "@/labs/brake";
import { stageCase, type Staged } from "@/labs/cases";
import { Clock } from "@/labs/clock";
import { onWhatIf, steer } from "@/labs/whatif";
import { canDraw } from "@/labs/draw";
import { marksOf } from "@/labs/marks";
import type { Look } from "@/labs/three/world";
import BrakeFlat from "./BrakeFlat";
import Curves from "./Curves";
import Flat from "./Flat";
import Timeline from "./Timeline";
import { useSound } from "./useSound";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const FLAT = "phycode-scene-2d";
const NONE = { top: 12, right: 0, bottom: 12, left: 0 };
/** Room for the numbers beside the car while the picture stands still. */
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

const Numbers: React.FC<{ items: [string, string][]; className: string; id?: string; large?: boolean; box?: React.RefObject<HTMLDListElement> }> = ({ items, className, id = "case-numbers", large, box }) => (
  <dl ref={box} className={`flex flex-wrap gap-y-1 ${large ? "gap-x-6" : "gap-x-4"} ${className}`} data-testid={id}>
    {items.map(([name, value]) => (
      <div key={name}><dt className={large ? "text-sm" : "text-xs text-muted"}>{name}</dt><dd className={`whitespace-nowrap font-mono ${large ? "min-w-[6.5ch] text-2xl font-semibold leading-tight" : ""}`}>{value}</dd></div>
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

const Player: React.FC<{ staged: Staged; fill: boolean | "picture"; compare: boolean; side?: React.ReactNode }> = ({ staged: real, fill, compare, side }) => {
  // A value that is only tried out. The answer of the code stays what it is.
  const [trying, setTrying] = useState<number | null>(null);
  const [wish, setWish] = useState(real.explore?.start ?? 0);
  const [tried, setTried] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);
  const staged = useMemo(() => (trying === null || !real.explore ? real : real.explore.make(trying)), [real, trying]);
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
  const [flat, setFlat] = useState(() => typeof window !== "undefined" && (localStorage.getItem(FLAT) === "yes" || !canDraw()));
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDListElement>(null);
  const [room, setRoom] = useState(0);
  const [span, setSpan] = useState(0);
  useEffect(() => {
    if (!box.current) return;
    const watch = new ResizeObserver(([entry]) => setSpan(entry.contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);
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
    const off = [clock.listen((c) => (setTime(c.time), setPlaying(c.playing), setSlow(c.slow))), clock.onEnd(() => setDone(true))];
    setDone(false);
    clock.set(run.length, run.short);
    clock.seek(staged.from);
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock, run, staged]);
  // It starts by itself, once, when the world is open.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    const begin = () => started.current || ((started.current = true), clock.play(staged.from));
    if (flat) return void begin();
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
  const again = () => {
    wake();
    started.current = true;
    // The new run is set by an effect, so it starts after that.
    setTimeout(() => clock.play(staged.from), 60);
  };
  const tryIt = (value: number | null) => {
    if (view === "right") setView("both");
    if (value !== null) setTried((all) => [value, ...all.filter((x) => x !== value)].slice(0, 6));
    setTrying(value);
    again();
  };
  const ask = useRef<(value: number) => void>(() => {});
  ask.current = (value) => {
    const { explore } = real;
    if (!explore) return;
    const near = Math.min(explore.max, Math.max(explore.min, value));
    setAsking(true);
    setWish(near);
    tryIt(near);
  };
  const askable = Boolean(real.explore);
  useEffect(() => (askable ? onWhatIf((value) => ask.current(value)) : undefined), [askable]);
  const jump = (t: number) => (clock.pause(), clock.seek(Math.min(run.length, t)));
  const press = () => {
    wake();
    if (playing) return clock.pause();
    clock.play(time >= run.length ? staged.from : time);
  };
  // A step is a thirtieth of a second, and far less where things are too quick to see.
  const step = (way: number) => {
    const quick = run.short && clock.time + way * 1e-6 >= run.short.from;
    clock.seek(Math.max(staged.from, clock.time + way * (quick ? run.short!.rate / 30 : 1 / 30)));
  };
  // Another part of the page may steer this player. Its first press counts as the start.
  const own = useRef({ seek: (_: number) => {}, play: () => {}, step });
  own.current = { seek: (t) => clock.seek(Math.max(staged.from, t)), play: () => clock.play(clock.time >= run.length ? staged.from : clock.time), step };
  const steered = useRef<ReturnType<typeof steer> | null>(null);
  const brakes = staged.id === "latest-brake";
  useEffect(() => {
    if (!brakes) return;
    const first = () => void (started.current = true);
    const link = (steered.current = steer({
      seek: (t) => (first(), own.current.seek(t)),
      pause: () => (first(), clock.pause()),
      play: () => (first(), own.current.play()),
      step: (way) => (first(), own.current.step(way)),
    }));
    return () => (link.leave(), void (steered.current = null));
  }, [brakes, clock]);
  const shown = alone ? "right" : trying === null ? "code" : "try";
  useEffect(() => void steered.current?.say({ time, from: staged.from, to: run.length, playing, shown }), [time, playing, shown, staged, run]);
  const numbers: [string, string][] = [["Time", `${Math.max(0, time).toFixed(2)} s`], ...staged.read(run, time)];
  // Over the picture stand only the two numbers that tell the story, large. All of them stand below or beside it.
  const few = numbers.filter(([name]) => ["Speed", "To the barrier", "Energy given"].includes(name)).map(([name, value]): [string, string] => [name, value.split(", ").pop()!]);
  const replaying = playing && run.short && time >= run.short.from && time < (run.short.to ?? Infinity) && clock.replay;
  const picture = (
    <>
      <div ref={box} className={`night relative w-full overflow-hidden rounded-lg bg-paper ${tall ? `${beside ? "min-h-0" : "min-h-[240px]"} flex-1` : "aspect-[4/3] sm:aspect-video"}`}>
        {flat ? staged.id === "latest-brake" ? <BrakeFlat run={run as BrakeRun} other={look.other ?? null} time={time} gold={Boolean(alone)} /> : <Flat look={look} time={time} /> : <View3D id={staged.id} look={look} clock={clock} tell={TELL} insets={NONE} onFail={() => setFlat(true)} turn={turn} clear={live} />}
        {replaying && <p className="absolute left-3 top-3 rounded bg-paper/80 px-2 py-1 text-sm">Slowed down {Math.round(1 / run.short!.rate)} times</p>}
        <Numbers box={live} items={few} large id="case-numbers-over" className="absolute right-2 top-2 rounded bg-paper/75 px-3 py-1.5 max-sm:hidden" />
        {trying !== null && <p className="absolute bottom-2 left-2 rounded bg-paper/90 px-3 py-1.5 text-sm" data-testid="case-trying">Only trying. Your code still says {real.explore!.start.toFixed(2)} s.</p>}
      </div>
      {staged.id === "latest-brake" && span > 0 && (
        <Timeline
          rows={[...(other && view === "both" ? [marksOf(other as BrakeRun, "right")] : []), marksOf(run as BrakeRun, alone ? "right" : "mine")]}
          whose={{ right: "The right answer", mine: trying === null ? "Your code" : "This try" }}
          from={staged.from}
          to={run.length}
          time={time}
          width={span}
          onPick={jump}
        />
      )}
      <input type="range" aria-label="Moment of the run" className="h-11 w-full cursor-pointer accent-link" min={staged.from} max={run.length} step={(run.length - staged.from) / 500 || 1} value={time} onChange={(event) => clock.seek(Number(event.target.value))} />
      <div className="flex flex-wrap gap-2">
        <button type="button" className={`${SMALL} min-w-[8.5rem]`} onClick={press} data-testid="case-play">
          {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
          {playing ? "Pause" : time >= run.length ? "Play again" : "Play"}
        </button>
        <button type="button" className={SMALL} aria-label="One step back" disabled={time <= staged.from} onClick={() => step(-1)}><ChevronLeft className="h-5 w-5" aria-hidden="true" /></button>
        <button type="button" className={SMALL} aria-label="One step forward" disabled={time >= run.length} onClick={() => step(1)}><ChevronRight className="h-5 w-5" aria-hidden="true" /></button>
        {run.short?.ask ? (
          <button type="button" className={SMALL} onClick={() => (wake(), clock.closer())} data-testid="case-closer">Watch the hit slowly</button>
        ) : (
          <button type="button" className={SMALL} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow motion</button>
        )}
        <button type="button" className={SMALL} onClick={() => setFlat(!flat)}>{flat ? "3D" : "2D"}</button>
        {sound.has && <button type="button" className={SMALL} aria-pressed={!sound.on} onClick={sound.toggle}>{sound.on ? "Mute" : "Sound on"}</button>}
        {real.explore && <button type="button" className={SMALL} aria-expanded={asking} onClick={() => setAsking(!asking)} data-testid="case-what-if">{real.explore.ask}</button>}
        {other && (
        <div className={`flex flex-wrap items-center gap-2 ${asking ? "max-sm:hidden" : ""}`} role="group" aria-label="Which car to show">
          {([["both", "Both cars"], ["mine", "Only your code"], ["right", "Only the right answer"]] as const).map(([id, name]) => (
            <button key={id} type="button" className={SMALL} aria-pressed={view === id} onClick={() => pick(id)} data-testid={`case-${id}`}>{name}</button>
          ))}
        </div>
        )}
      </div>
      {real.explore && asking && (
        <div className="space-y-2 rounded bg-surface p-3" data-testid="case-explore">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <label className="flex min-w-[14rem] flex-1 items-center gap-3 text-base">
              <span className="whitespace-nowrap">{real.explore.name} <span className="font-mono font-semibold">{wish.toFixed(2)} s</span></span>
              <input type="range" className="h-11 min-w-0 flex-1 cursor-pointer accent-link" min={real.explore.min} max={real.explore.max} step={real.explore.step} value={wish} onChange={(event) => setWish(Number(event.target.value))} data-testid="case-explore-value" />
            </label>
            <button type="button" className={`${SMALL} bg-elevated`} onClick={() => tryIt(wish)} data-testid="case-explore-play">Watch this one</button>
            {trying !== null && <button type="button" className={SMALL} onClick={() => (setWish(real.explore!.start), tryIt(null))} data-testid="case-explore-back">Back to my code</button>}
          </div>
          {tried.length > 0 && (
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-label="Times you tried" data-testid="case-tried">
              {[...tried].sort((x, y) => y - x).map((x) => <li key={x} className={x === trying ? "font-semibold" : ""}><span className="font-mono">{x.toFixed(2)} s</span> {real.explore!.outcome(x)}</li>)}
            </ul>
          )}
          <p className="text-sm text-muted">This only tries times out. It does not change your code or count as a solution.</p>
        </div>
      )}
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
    <div ref={root} data-testid="case-world" data-done={done} data-view={view} data-beside={beside} className={beside ? "flex min-h-0 flex-1 gap-4" : fill ? "min-h-0 flex-1 space-y-3 overflow-y-auto" : "space-y-3"}>
      {!beside && !only && tell}
      <div key="picture" className={beside ? "flex min-h-0 min-w-0 flex-[7] flex-col gap-2" : only ? "flex min-h-full flex-col gap-1" : "space-y-3"}>{picture}</div>
      <div key="about" className={beside ? "min-h-0 min-w-0 flex-[3] space-y-3 overflow-y-auto pr-1" : "space-y-3"}>
        {beside && tell}
        {fill && side}
        <Numbers items={numbers} className="" />
        {about}
      </div>
    </div>
  );
};

export default CaseWorld;
