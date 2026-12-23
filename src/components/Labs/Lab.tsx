import { Box, Camera, MoveUpRight, Share2, Square } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { snap } from "@/components/Learn/scenes/kit";
import Maths from "@/components/Learn/Maths";
import { Clock } from "@/labs/clock";
import { runOf } from "@/labs/physics";
import { changedBetween, useLab, type Mode } from "@/labs/session";
import { dialsOf, TASKS, type Guess } from "@/labs/tasks";
import type { Insets } from "@/labs/three/stage";
import type { Look } from "@/labs/three/world";
import type { Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import Flat from "./Flat";
import Scale from "./Scale";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const CodePanel = dynamic(() => import("./CodePanel"), { ssr: false });
const FLAT = "phycode-scene-2d";
const MODES: { id: Mode; name: string }[] = [{ id: "play", name: "Play" }, { id: "lab", name: "Lab" }, { id: "code", name: "Code" }];
const QUIET = "inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded bg-paper/80 px-3 text-sm font-semibold text-ink hover:bg-elevated aria-pressed:text-link";
const canDraw = () => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};
const rounded = ({ min = 0, max, step }: Guess, value: number) => Number((Math.round(Math.min(max, Math.max(min, value)) / step) * step).toPrecision(8));
/** The time in the unit that suits the run. */
const clockOf = (t: number, length: number) => (length > 5e5 ? `${(t / 86400).toFixed(1)} days` : length > 1200 ? `${(t / 3600).toFixed(2)} h` : `${t.toFixed(2)} s`);
const useBrowserLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** One slider in the control bar. */
const Dial: React.FC<{ id: string; name: string; unit: string; min: number; max: number; step: number; value: number | null; onChange: (value: number) => void; gold?: boolean; disabled?: boolean }> = ({ id, name, unit, min, max, step, value, onChange, gold, disabled }) => (
  <div className="min-w-0 flex-1">
    <label htmlFor={id} className="flex items-baseline justify-between gap-2">
      <span className={`truncate ${gold ? "text-link" : "text-muted"}`}>{name}</span>
      <span className={`whitespace-nowrap font-mono ${gold ? "text-link" : ""}`}>{value === null ? "?" : `${show(value)}${unit === "°" ? "" : " "}${unit}`}</span>
    </label>
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value ?? min}
      disabled={disabled}
      aria-valuetext={value === null ? "Not guessed yet" : `${show(value)} ${unit}`}
      onChange={(event) => onChange(Number(event.target.value))}
      className={`h-11 w-full cursor-pointer accent-link disabled:opacity-40 ${value === null ? "opacity-60" : ""}`}
    />
  </div>
);

/**
 * A laboratory world: the scene fills the screen, and one bar holds the controls.
 * Play, Lab and Code are three ways to use the same settings, the same run and the same clock.
 */
const Lab: React.FC<{ equation: Equation; values: Env; onChange: (values: Env) => void; owner: string; onTry?: () => void }> = ({ equation, values: given, onChange, owner, onTry }) => {
  const task = TASKS[equation.id];
  const dials = useMemo(() => dialsOf(equation.id), [equation.id]);
  const router = useRouter();
  const { record, patch, add } = useLab(owner, equation.id);
  const { mode } = record;
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [guess, setGuess] = useState<number | null>(null);
  const [guess2, setGuess2] = useState<number | null>(null);
  const [coded, setCoded] = useState<number | null>(null);
  const [asking, setAsking] = useState(false);
  const [view, setView] = useState<"unknown" | "3d" | "2d">("unknown");
  const [able, setAble] = useState(true);
  const [camera, setCamera] = useState("auto");
  const [arrows, setArrows] = useState(false);
  const [tab, setTab] = useState(dials.find((v) => !(v.id in task.fixed))!.id);
  const [said, setSaid] = useState("");
  /** The run that was finished and can be shown and judged. */
  const [done, setDone] = useState(false);
  const [insets, setInsets] = useState<Insets>({ top: 0, right: 0, bottom: 0, left: 0 });
  const shell = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const soon = useRef(false);
  const turn = useRef<{ straighten: () => void; nudge: (yaw: number, pitch: number, zoom?: number) => void } | null>(null);

  const asked = Number(router.query.goal);
  const linked = Number.isFinite(asked) && asked >= task.range[0] && asked <= task.range[1] ? asked : null;
  const goal = mode === "play" ? (record.goal ?? linked ?? task.goals[0]) : null;
  /** The settings of the world. The goal, or the student's own code, can set some of them. */
  const values = useMemo(() => {
    if (mode === "play" && goal !== null && task.fix) return { ...given, ...task.fix(goal) };
    if (mode === "code" && coded !== null && task.coded) return { ...given, ...task.coded(coded) };
    return given;
  }, [mode, goal, coded, given, task]);
  const run = useMemo(() => runOf(equation.id, values), [equation.id, values]);
  const mine = record.tries.filter((t) => t.mode === "play" && t.goal === goal);
  const since = mine.length ? ((mine.length - 1) % task.tries) + 1 : 0;
  const last = record.tries[record.tries.length - 1];
  const older = done ? record.tries.slice(0, -1) : record.tries;
  // A mark on the scale of the result. Where a world asks for something else, only the code gives one.
  const marker = mode === "code" ? coded : task.guess.of ? null : guess;
  const pair: [number | null, number | null] = [mode === "play" ? guess : null, mode === "play" ? guess2 : null];
  const won = done && last?.hit;

  useEffect(() => {
    setAble(canDraw());
    setView(localStorage.getItem(FLAT) !== "yes" && canDraw() ? "3d" : "2d");
  }, []);
  useEffect(() => {
    if (linked !== null) patch({ goal: linked });
    // Only when the link itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked, owner]);
  useEffect(() => clock.listen((c) => (setTime(c.time), setPlaying(c.playing), setSlow(c.slow))), [clock]);
  useEffect(() => () => clock.dispose(), [clock]);
  // New settings start a new run. The old one stays as a trace.
  useEffect(() => {
    clock.set(run.length, run.short);
    setDone(false);
    setSaid("");
    // The answer of the code changed the run itself, so it starts now.
    if (soon.current) clock.play(0);
    soon.current = false;
  }, [clock, run]);

  const finish = useRef(() => {});
  finish.current = () => {
    if (done) return;
    setDone(true);
    add(values, mode === "code" ? coded : guess, goal, task.within, mode, mode === "play" ? guess2 : null, !task.rule || task.rule.fair(values));
    setSaid(task.tell(run));
    onTry?.();
  };
  useEffect(() => clock.onEnd(() => finish.current()), [clock]);

  // The camera keeps the subject in the part of the picture that the controls leave free.
  useBrowserLayout(() => {
    const measure = () => {
      const all = shell.current?.getBoundingClientRect();
      if (!all) return;
      const s = side.current?.getBoundingClientRect();
      const beside = s && s.width < all.width * 0.7 ? s.width : 0;
      const b = bar.current?.getBoundingClientRect().height ?? 0;
      const next = { top: top.current?.getBoundingClientRect().height ?? 0, bottom: b + (s && !beside ? s.height : 0), right: beside, left: 0 };
      setInsets((old) => (Object.keys(next).every((k) => Math.abs(old[k as keyof Insets] - next[k as keyof Insets]) < 1) ? old : next));
    };
    measure();
    const sizes = new ResizeObserver(measure);
    [shell.current, top.current, bar.current, side.current].forEach((e) => e && sizes.observe(e));
    return () => sizes.disconnect();
  }, [mode, view]);

  const change = useCallback(
    (id: string, value: number) => {
      // What the challenge holds still cannot be dragged in the scene either.
      if (mode === "play" && id in task.fixed) return;
      const next = snap({ ...equation, vars: dials }, id, value);
      if (next !== values[id]) onChange({ ...values, [id]: next });
    },
    [equation, dials, values, onChange, mode, task],
  );
  const setMark = useCallback(
    (value: number) => {
      setGuess(rounded(task.guess, value));
      setAsking(false);
    },
    [task],
  );
  const setMark2 = useCallback(
    (value: number) => {
      setGuess2(rounded(task.guess2!, value));
      setAsking(false);
    },
    [task],
  );
  const tell = useMemo(() => ({ change, guess: (x: number) => mode !== "code" && !playing && setMark(x), guess2: (x: number) => mode !== "code" && !playing && setMark2(x), goal: () => {} }), [change, setMark, setMark2, mode, playing]);
  const start = () => {
    if (playing) return clock.pause();
    if (time > 0 && time < run.length) return clock.play();
    // A guess comes before the answer.
    const open = guess === null ? "guess" : task.guess2 && guess2 === null ? "guess2" : null;
    if (mode === "play" && open && !done) {
      setAsking(true);
      setTab(open);
      document.getElementById(`lab-${open}`)?.focus();
      return;
    }
    clock.play(0);
  };
  const again = () => {
    if (task.rule) onChange(task.start);
    clock.set(run.length, run.short);
    setDone(false);
    setSaid("");
    turn.current?.straighten();
  };
  const next = () => {
    const at = task.goals.indexOf(goal ?? -1);
    patch({ goal: task.goals[(at + 1) % task.goals.length] });
    setGuess(null);
    setGuess2(null);
    again();
  };
  const choose = (to: Mode) => {
    patch({ mode: to });
    if (to === "play") onChange({ ...values, ...task.fixed });
  };
  const flat = (on: boolean) => {
    try {
      localStorage.setItem(FLAT, on ? "yes" : "no");
    } catch {}
    setView(on ? "2d" : "3d");
  };
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?goal=${goal ?? task.goals[0]}`;
    const text = `${task.say(goal ?? task.goals[0])} Can you do it in ${task.tries} tries?`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) await navigator.share({ title: "PhyCode", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setSaid("Challenge link copied. It does not give the answer away.");
      }
    } catch {} // The student closed the share sheet.
  };

  const look: Look = useMemo(
    () => ({
      values,
      run,
      guess: marker,
      pair,
      goal,
      within: task.within,
      before: older.slice(-3).reverse().map((t) => runOf(equation.id, t.values)),
      open: mode === "lab" || done,
      arrows,
      camera,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [values, run, marker, ...pair, goal, task, record.tries, done, mode, arrows, camera, equation.id],
  );
  const vars = (mode === "code" ? equation.vars : dials).filter((v) => mode !== "play" || !(v.id in task.fixed));
  const off = done && last ? (goal !== null ? last.result - goal : null) : null;
  const earlier = done && last ? record.tries[record.tries.length - 2] : undefined;
  const changed = earlier && last ? changedBetween(earlier, last) : [];
  const offBy = (ask: Guess, value: number) => `${ask.name ? `${ask.name.toLowerCase()} ` : ""}${show(Number(Math.abs(value - (ask.of ? ask.of(run) : run.result)).toPrecision(3)))} ${ask.unit}`;
  const f = task.meters(run, time);
  const moving = playing || (time > 0 && time < run.length);
  const button = playing ? "Pause" : moving ? "Go on" : done ? (mode === "play" && !won ? "Try again" : "Watch again") : task.verb;

  return (
    <section
      ref={shell}
      aria-label={equation.title}
      data-testid="lab"
      data-mode={mode}
      data-view={view}
      data-done={done}
      className="night relative h-[calc(100svh-4.75rem)] min-h-[540px] w-full select-none overflow-hidden bg-paper"
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const move = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[event.key];
        if (move) turn.current?.nudge(move[0], move[1]);
        if (move) event.preventDefault();
      }}
      tabIndex={0}
    >
      {view === "3d" && <View3D id={equation.id} look={look} clock={clock} tell={tell} insets={insets} onFail={() => (setAble(false), setView("2d"))} turn={turn} />}
      {view === "2d" && (
        <div className="absolute inset-x-0" style={{ top: insets.top, bottom: insets.bottom, right: insets.right }}>
          <Flat look={look} time={time} />
        </div>
      )}

      <div ref={top} className={`pointer-events-none absolute left-0 top-0 ${mode === "code" ? "right-0 sm:right-[27rem]" : "right-0"} flex flex-wrap items-start justify-between gap-x-6 gap-y-2 bg-gradient-to-b from-paper/95 via-paper/60 to-transparent p-4 pb-8 sm:p-6`}>
        <div className="max-w-2xl [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">
          <h1 className={mode === "play" ? "font-sans text-sm font-semibold text-muted" : "text-3xl sm:text-4xl"}>{equation.title}</h1>
          {mode === "play" && goal !== null && (
            <>
              <p className="mt-1 font-heading text-2xl leading-tight sm:text-4xl" data-testid="challenge">{task.say(goal)}</p>
              <p className="mt-2 flex items-center gap-2" aria-label={`${since} of ${task.tries} tries used`}>
                {Array.from({ length: task.tries }, (_, i) => {
                  const old = mine[mine.length - since + i];
                  return <span key={i} className={`h-3 w-3 rounded-full border-2 ${i < since ? (old?.hit ? "border-success bg-success" : "border-danger bg-danger") : "border-ink/70"}`} />;
                })}
              </p>
            </>
          )}
        </div>
        <div className="pointer-events-auto flex flex-wrap items-center gap-1 sm:gap-2">
          <div role="group" aria-label="Way of working" className="flex rounded bg-paper/80">
            {MODES.map(({ id, name }) => (
              <button key={id} type="button" aria-pressed={mode === id} onClick={() => choose(id)} className={`min-h-[44px] rounded px-2 font-semibold sm:px-4 ${mode === id ? "bg-elevated text-link" : "text-muted hover:text-ink"}`}>
                {name}
              </button>
            ))}
          </div>
          {view === "3d" && (
            <button type="button" className={QUIET} onClick={() => { const all = task.cameras; setCamera(all[(all.findIndex((c) => c.id === camera) + 1) % all.length].id); turn.current?.straighten(); }}>
              <Camera className="h-5 w-5" aria-hidden="true" /><span className="sr-only">Camera: </span><span className="max-sm:sr-only">{task.cameras.find((c) => c.id === camera)?.name}</span>
            </button>
          )}
          {view === "3d" && mode !== "play" && <button type="button" className={QUIET} aria-pressed={arrows} onClick={() => setArrows(!arrows)}><MoveUpRight className="h-5 w-5" aria-hidden="true" /><span className="max-sm:sr-only">Arrows</span></button>}
          {able && <button type="button" className={QUIET} onClick={() => flat(view === "3d")}>{view === "3d" ? <Square className="h-5 w-5" aria-hidden="true" /> : <Box className="h-5 w-5" aria-hidden="true" />}<span className="max-sm:sr-only">{view === "3d" ? "2D" : "3D"}</span></button>}
          {mode === "play" && <button type="button" className={QUIET} onClick={share}><Share2 className="h-5 w-5" aria-hidden="true" /><span className="max-sm:sr-only">Share</span></button>}
        </div>
      </div>

      {mode === "code" && (
        <div ref={side} className="absolute inset-x-0 bottom-0 z-10 h-[52%] overflow-y-auto bg-paper/95 p-4 sm:inset-x-auto sm:right-0 sm:top-0 sm:h-auto sm:w-[27rem] sm:p-6 sm:pt-24" data-testid="code-panel">
          <CodePanel
            equation={equation}
            values={values}
            say={task.code}
            source={record.code}
            onSource={(code) => patch({ code })}
            onAnswer={(value) => {
              soon.current = Boolean(task.coded) && value !== null && value !== coded;
              setCoded(value);
              clock.set(run.length, run.short);
              setDone(false);
              if (value !== null) clock.play(0);
            }}
          />
        </div>
      )}

      <div ref={bar} className={`pointer-events-none absolute bottom-0 left-0 bg-gradient-to-t from-paper via-paper/90 to-transparent [&_button]:pointer-events-auto [&_input]:pointer-events-auto  pb-4 pl-4 pr-[5.5rem] pt-8 sm:pl-6 ${mode === "code" ? "right-0 max-sm:hidden sm:right-[27rem]" : "right-0"}`}>
        <div className="mb-2 flex min-h-[2rem] flex-wrap items-end justify-between gap-x-8 gap-y-1">
          <p role="status" className="text-lg" data-testid="outcome">
            {asking && !done && <span className="text-link">Guess first. {(guess === null ? task.guess : task.guess2 ?? task.guess).ask}</span>}
            {playing && run.short && time >= run.short.from && run.short.rate < 0.67 && <span className="text-muted">Slowed down {Math.round(1 / run.short.rate)} times</span>}
            {said && !done && <span className="text-muted">{said}</span>}
            {done && (
              <>
                <strong className="text-2xl font-semibold">{said}.</strong>{" "}
                {off !== null && (won ? <span className="text-success">On the target. </span> : task.rule && !task.rule.fair(values) ? <span>{task.rule.say} </span> : task.miss ? <span>{task.miss(last!.result, goal!)} </span> : <span>{show(Number(Math.abs(off).toPrecision(3)))} {task.unit ?? equation.unit} {off < 0 ? task.near : task.over}. </span>)}
                {last?.guess != null && mode === "play" && <span className="text-muted">{task.guess2 && last.guess2 != null ? `Your guesses: ${offBy(task.guess, last.guess)} off, ${offBy(task.guess2, last.guess2)} off.` : `Your guess was ${offBy(task.guess, last.guess)} off.`} </span>}
                {earlier && changed.length === 1 && <span className="text-muted">Last time, with {dials.find((v) => v.id === changed[0])?.symbol} = {show(earlier.values[changed[0]])}: {show(Number(earlier.result.toPrecision(4)))} {task.unit ?? equation.unit}.</span>}
              </>
            )}
          </p>
          {task.scale && view === "3d" && <Scale look={look} time={time} unit={task.unit ?? equation.unit} name={equation.result} />}
          <dl className={`flex gap-4 max-sm:-mr-16 max-sm:gap-3 whitespace-nowrap font-mono max-sm:text-sm sm:gap-5 ${moving || done ? "" : "max-sm:hidden"}`} data-testid="meters" aria-label="Measured now">
            {[...(task.timeless ? [] : [["Time", clockOf(time, run.length)]]), ...f].map(([name, value]) => (
              <div key={name} className="text-right">
                <dt className="font-sans text-xs text-muted">{name}</dt>
                <dd className="min-w-[3.6rem] sm:min-w-[4.2rem]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {(moving || done) && (
          <div className="flex items-center gap-3">
            <input type="range" aria-label="Moment of the run" min={0} max={run.length || 1} step={(run.length || 1) / 400} value={time} onChange={(event) => clock.seek(Number(event.target.value))} className="h-11 flex-1 cursor-pointer accent-link" />
            <button type="button" className={QUIET} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow motion</button>
          </div>
        )}
        <div className="flex gap-x-6 gap-y-2 max-sm:flex-col sm:items-end">
          {/* On a phone one dial at a time, chosen above it. */}
          <div className={`min-w-0 flex-1 ${moving ? "max-sm:hidden" : ""}`}>
            <div className="mb-1 flex gap-1 sm:hidden" role="group" aria-label="What to change">
              {[...vars.map(({ id, symbol }) => ({ id, name: symbol })), ...(mode === "play" ? [{ id: "guess", name: task.guess.name ?? "Guess" }, ...(task.guess2 ? [{ id: "guess2", name: task.guess2.name ?? "Guess" }] : [])] : [])].map(({ id, name }) => (
                <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-[40px] flex-1 rounded px-3 font-semibold ${tab === id ? "bg-elevated text-link" : "bg-paper/60 text-muted"}`}>
                  {name}
                </button>
              ))}
            </div>
            <div className="flex gap-6">
              {vars.map((v) => (
                <div key={v.id} className={`min-w-0 flex-1 ${tab === v.id ? "" : "max-sm:hidden"}`}>
                  <Dial {...v} name={mode === "code" ? v.symbol : v.name} id={`lab-${v.id}`} value={values[v.id]} onChange={(x) => change(v.id, x)} disabled={playing} />
                </div>
              ))}
              {mode === "play" && (
                <div className={`min-w-0 flex-1 ${tab === "guess" ? "" : "max-sm:hidden"}`}>
                  <Dial id="lab-guess" name={task.guess.ask} unit={task.guess.unit} min={task.guess.min ?? 0} max={task.guess.max} step={task.guess.step} value={guess} onChange={setMark} gold disabled={playing || done} />
                </div>
              )}
              {mode === "play" && task.guess2 && (
                <div className={`min-w-0 flex-1 ${tab === "guess2" ? "" : "max-sm:hidden"}`}>
                  <Dial id="lab-guess2" name={task.guess2.ask} unit={task.guess2.unit} min={task.guess2.min ?? 0} max={task.guess2.max} step={task.guess2.step} value={guess2} onChange={setMark2} gold disabled={playing || done} />
                </div>
              )}
            </div>
          </div>
          <div className="flex flex-row-reverse gap-2">
            <button type="button" onClick={done && mode === "play" && !won ? again : start} data-testid="go" className="min-h-[52px] min-w-[7.5rem] rounded max-sm:flex-1 bg-action px-6 text-lg font-semibold text-onAction hover:bg-actionHover">
              {button}
            </button>
            {done && mode === "play" && (won || since >= task.tries) && <button type="button" onClick={next} className="min-h-[52px] rounded bg-elevated px-4 font-semibold">Next target</button>}
          </div>
        </div>
        {mode === "lab" && (
          <p className="mt-1 text-lg">
            <Maths left={equation.left} right={equation.python} /> <span className="font-mono text-link" data-testid="value">= {show(Math.abs(run.result) < 1e-9 ? 0 : run.result)}</span> <span className="text-muted">{equation.unit}</span>
            {clock.pace > 1.05 && <span className="ml-4 text-muted">Shown {clock.pace < 100 ? clock.pace.toFixed(1) : Math.round(clock.pace).toLocaleString("en")}× faster than real time.</span>}
            {task.note && <span className="ml-4 text-base text-muted max-sm:hidden">{task.note}</span>}
            {task.credit && <a href={task.credit.href} target="_blank" rel="noreferrer" className="pointer-events-auto ml-4 text-sm text-muted underline max-sm:ml-0 max-sm:block">{task.credit.text}</a>}
          </p>
        )}
      </div>
    </section>
  );
};

export default Lab;
