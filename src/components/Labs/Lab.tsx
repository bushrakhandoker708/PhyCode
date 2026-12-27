import { ArrowLeft, ChevronDown } from "lucide-react";
import { PhiReturn } from "@/components/Phi/PhiPlay";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { snap } from "@/components/Learn/scenes/kit";
import Maths from "@/components/Learn/Maths";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import { useSound } from "./useSound";
import { codeOf } from "@/labs/feedback";
import { runOf } from "@/labs/physics";
import { changedBetween, useLab, type Mode } from "@/labs/session";
import { dialsOf, TASKS } from "@/labs/tasks";
import { sideOf, WORDS } from "@/labs/words";
import type { Insets } from "@/labs/three/stage";
import type { Look } from "@/labs/three/world";
import type { Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import { carts, nameOf } from "@/labs/compare";
import Flat from "./Flat";
import PullRule from "./PullRule";
import Result from "./Result";
import Scale from "./Scale";
import { useCompanion } from "./useCompanion";

const View3D = dynamic(() => import("./View3D"), { ssr: false });
const CodePanel = dynamic(() => import("./CodePanel"), { ssr: false });
const Compare = dynamic(() => import("./Compare"), { ssr: false });
const FLAT = "phycode-scene-2d";
const COACH = "phycode-labs-shown";
const MODES: { id: Mode; name: string }[] = [{ id: "play", name: "Challenge" }, { id: "lab", name: "Free play" }, { id: "code", name: "Code" }];
const QUIET = "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded bg-paper/80 px-2.5 text-sm sm:px-3 font-semibold text-ink hover:bg-elevated aria-pressed:text-link";
const ITEM = "min-h-[44px] rounded px-3 text-left hover:bg-elevated";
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
const Lab: React.FC<{ equation: Equation; values: Env; onChange: (values: Env) => void; owner: string; onTry?: () => void; outside?: number }> = ({ equation, values: given, onChange, owner, onTry, outside = 0 }) => {
  const task = TASKS[equation.id];
  const words = WORDS[equation.id];
  const dials = useMemo(() => dialsOf(equation.id), [equation.id]);
  const router = useRouter();
  const { record, patch, add } = useLab(owner, equation.id);
  const { mode } = record;
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [coded, setCoded] = useState<number | null>(null);
  /** The question before a run is open. */
  const [asking, setAsking] = useState(false);
  const [bet, setBet] = useState<number | null>(null);
  /** The step of the first visit: the sliders, the button, the question. 0 is off. */
  const [step, setStep] = useState(0);
  const [more, setMore] = useState(false);
  /** The time slider and slow motion, for those who want them. */
  const [tools, setTools] = useState(false);
  const [view, setView] = useState<"unknown" | "3d" | "2d">("unknown");
  const [able, setAble] = useState(true);
  /** The two carts that are compared. Only the crash laboratory has this. */
  const [pair, setPair] = useState<{ list: Env[]; first: [number, number] } | null>(null);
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
  const card = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLDivElement>(null);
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
  const sound = useSound(equation.id, clock, run);
  const last = record.tries[record.tries.length - 1];
  const older = done ? record.tries.slice(0, -1) : record.tries;
  // Only the student's own code puts a mark in the world. A bet has no exact number.
  const marker = mode === "code" ? coded : null;
  const won = done && last?.hit;

  useEffect(() => {
    setAble(canDraw());
    setView(localStorage.getItem(FLAT) !== "yes" && canDraw() ? "3d" : "2d");
    if (localStorage.getItem(COACH) !== "yes") setStep(1);
  }, []);
  useEffect(() => {
    if (linked !== null) patch({ goal: linked });
    // Only when the link itself changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linked, owner]);
  // A change made elsewhere on the page (`outside` counts them) is free play. A challenge holds some settings still, for every view of them.
  const seen = useRef(outside);
  useEffect(() => {
    const held = { ...task.fixed, ...(goal === null ? {} : task.fix?.(goal)) };
    const free = Object.keys(held).every((id) => given[id] === held[id]);
    const moved = seen.current !== outside;
    seen.current = outside;
    if (mode !== "play" || free) return;
    if (moved) patch({ mode: "lab" });
    else onChange({ ...given, ...held });
  }, [outside, given, goal, mode, task, onChange, patch]);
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
    add(values, mode === "code" ? coded : null, goal, task.within, mode, bet, !task.rule || task.rule.fair(values));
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
      const c = card.current?.getBoundingClientRect();
      const next = { top: top.current?.getBoundingClientRect().height ?? 0, bottom: b + (s && !beside ? s.height : 0), right: beside, left: c && c.width < all.width * 0.5 ? c.right - all.left : 0 };
      setInsets((old) => (Object.keys(next).every((k) => Math.abs(old[k as keyof Insets] - next[k as keyof Insets]) < 1) ? old : next));
    };
    measure();
    const sizes = new ResizeObserver(measure);
    [shell.current, top.current, bar.current, side.current, card.current].forEach((e) => e && sizes.observe(e));
    return () => sizes.disconnect();
  }, [mode, view, done]);

  const change = useCallback(
    (id: string, value: number) => {
      // What the challenge holds still cannot be dragged in the scene either.
      if (mode === "play" && id in task.fixed) return;
      const next = snap({ ...equation, vars: dials }, id, value);
      if (next !== values[id]) onChange({ ...values, [id]: next });
    },
    [equation, dials, values, onChange, mode, task],
  );
  const tell = useMemo(() => ({ change, guess: () => {}, guess2: () => {}, goal: () => {} }), [change]);
  const learned = useCallback(() => {
    setStep(0);
    try {
      localStorage.setItem(COACH, "yes");
    } catch {}
  }, []);
  // The first slider that is moved ends the first step.
  const first = useRef(given);
  useEffect(() => {
    if (step === 1 && first.current !== given && dials.some((v) => !(v.id in task.fixed) && first.current[v.id] !== given[v.id])) setStep(2);
    first.current = given;
  }, [given, step, dials, task]);
  const start = () => {
    sound.wake();
    if (playing) return clock.pause();
    if (time > 0 && time < run.length) return clock.play();
    // A bet comes before the answer. One tap on it starts the run.
    if (mode !== "play" || done) return clock.play(0);
    if (step) setStep(3);
    setAsking(true);
  };
  const go = (side: number | null) => {
    setBet(side);
    setAsking(false);
    if (step) learned();
    clock.play(0);
  };
  useEffect(() => {
    if (!asking) return;
    question.current?.querySelector("button")?.focus();
    const leave = (event: KeyboardEvent) => event.key === "Escape" && setAsking(false);
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [asking]);
  const again = () => {
    if (task.rule) onChange(task.start);
    setBet(null);
    clock.set(run.length, run.short);
    setDone(false);
    setSaid("");
    turn.current?.straighten();
  };
  const next = () => {
    const at = task.goals.indexOf(goal ?? -1);
    patch({ goal: task.goals[(at + 1) % task.goals.length] });
    again();
  };
  const choose = (to: Mode) => {
    setAsking(false);
    setMore(false);
    if (step) learned();
    patch({ mode: to });
    if (to === "play") onChange({ ...values, ...task.fixed });
  };
  const flat = (on: boolean) => {
    try {
      localStorage.setItem(FLAT, on ? "yes" : "no");
    } catch {}
    setView(on ? "2d" : "3d");
  };
  const tried = useMemo(() => (equation.id === "kinetic-energy" ? carts(record) : []), [equation.id, record]);
  /** The last cart against the one of the same energy, or against the try before. */
  const compare = (energy: boolean) => {
    if (tried.length < 2) return;
    clock.pause();
    setMore(false);
    setPair({ list: tried, first: [0, energy ? tried.length - 1 : 1] });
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

  const phi = useCompanion(equation.id === "second-law", playing ? "focused" : won ? "ready" : "curious");
  const look: Look = useMemo(
    () => ({
      quill: phi,
      values,
      run,
      guess: marker,
      pair: [null, null],
      goal,
      within: task.within,
      before: older.slice(-3).reverse().map((t) => runOf(equation.id, t.values)),
      open: mode === "lab" || done,
      arrows,
      camera,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phi, values, run, marker, goal, task, record.tries, done, mode, arrows, camera, equation.id],
  );
  const vars = (mode === "code" ? equation.vars : dials).filter((v) => mode !== "play" || !(v.id in task.fixed));
  const off = done && last ? (goal !== null ? last.result - goal : null) : null;
  const earlier = done && last ? record.tries[record.tries.length - 2] : undefined;
  const changed = earlier && last ? changedBetween(earlier, last) : [];
  const fair = !task.rule || task.rule.fair(values);
  const where = off === null ? 0 : sideOf(off, task.within);
  const bets = goal === null ? null : words.bets(goal);
  const many = vars.length > 3;
  const dim = (at: number) => (step && step !== at ? "opacity-30" : "");
  const f = task.meters(run, time, look.open);
  const moving = playing || (time > 0 && time < run.length);
  const button = playing ? "Pause" : moving ? "Go on" : done ? (mode !== "play" ? "Watch again" : won ? "New target" : "Try again") : task.verb;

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
      {view === "3d" && !pair && <View3D id={equation.id} look={look} clock={clock} tell={tell} insets={insets} onFail={() => (setAble(false), setView("2d"))} turn={turn} />}
      {view === "2d" && (
        <div className="absolute inset-x-0" style={{ top: insets.top, bottom: insets.bottom, right: insets.right }}>
          <Flat look={look} time={time} />
        </div>
      )}

      <div ref={top} className={`z-10 pointer-events-none absolute left-0 top-0 ${mode === "code" ? "right-0 sm:right-[27rem]" : "right-0"} flex flex-wrap items-start justify-between gap-x-6 gap-y-2 bg-gradient-to-b from-paper/95 via-paper/60 to-transparent p-4 pb-8 sm:p-6`}>
        <div className="max-w-2xl [text-shadow:0_1px_8px_rgb(0_0_0/0.7)]">
          <Link href="/experiment" className="pointer-events-auto -my-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-ink hover:text-link">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />All experiments
          </Link>
          <PhiReturn className="pointer-events-auto -my-2 ml-4 inline-flex" />
          <h1 className={mode === "play" ? "sr-only" : "text-3xl sm:text-4xl"}>{equation.title}</h1>
          {mode === "play" && goal !== null && (
            <>
              <p className="font-heading text-2xl leading-tight sm:text-4xl" data-testid="challenge">{task.say(goal).replace(/(\d) /g, "$1\u00a0")}</p>
              {!done && <p className="mt-1 text-base sm:text-lg">{words.why}</p>}
            </>
          )}
        </div>
        <div className={`pointer-events-auto relative flex flex-wrap items-center gap-1 sm:gap-2 ${step ? "opacity-30" : ""}`}>
          {/* The challenge comes first. Every other way to work is one press further. */}
          {mode !== "play" && <button type="button" className={QUIET} onClick={() => choose("play")}>Back to the challenge</button>}
          <button type="button" className={QUIET} aria-expanded={more} onClick={() => setMore(!more)} data-testid="more">More controls<ChevronDown className="h-4 w-4 max-sm:hidden" aria-hidden="true" /></button>
          {more && (
            <div className="absolute right-0 top-full z-20 mt-1 flex w-60 flex-col rounded bg-surface p-1 shadow-lg max-sm:left-0 max-sm:right-auto" onKeyDown={(event) => event.key === "Escape" && (setMore(false), (event.currentTarget.parentElement?.querySelector("[data-testid=more]") as HTMLElement | null)?.focus())}>
              {MODES.filter((m) => m.id !== mode).map(({ id, name }) => <button key={id} type="button" className={ITEM} onClick={() => choose(id)}>{name}</button>)}
              {able && <button type="button" className={ITEM} onClick={() => (setMore(false), flat(view === "3d"))}>{view === "3d" ? "2D" : "3D"}</button>}
              <button type="button" className={ITEM} aria-pressed={tools} onClick={() => (setMore(false), setTools(!tools))} data-testid="tools">{tools ? "Hide time and slow motion" : "Time and slow motion"}</button>
              {sound.has && <button type="button" className={ITEM} aria-pressed={!sound.on} onClick={sound.toggle} data-testid="mute">{sound.on ? "Mute" : "Sound on"}</button>}
              {view === "3d" && (
                <button type="button" className={ITEM} onClick={() => { const all = task.cameras; setCamera(all[(all.findIndex((c) => c.id === camera) + 1) % all.length].id); turn.current?.straighten(); }}>
                  Camera: {task.cameras.find((c) => c.id === camera)?.name}
                </button>
              )}
              {view === "3d" && mode !== "play" && <button type="button" className={ITEM} aria-pressed={arrows} onClick={() => setArrows(!arrows)}>{arrows ? "Hide the arrows" : "Show the arrows"}</button>}
              {mode === "play" && <button type="button" className={ITEM} onClick={() => (setMore(false), void share())}>Share this challenge</button>}
              {tried.length > 1 && <button type="button" className={ITEM} onClick={() => compare(false)}>Compare two runs</button>}
              <button type="button" className={ITEM} onClick={() => { choose("play"); again(); setStep(1); }}>Show me how</button>
            </div>
          )}
        </div>
      </div>

      {pair && <Compare list={pair.list} first={pair.first} flat={view === "2d"} onClose={() => setPair(null)} />}

      {/* The first visit: the scene is darker, and only the control of this step is bright. */}
      {step > 0 && !asking && <div className="pointer-events-none absolute inset-0 bg-paper/45" aria-hidden="true" />}

      {asking && bets && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-paper/45 p-4" onClick={(event) => event.target === event.currentTarget && setAsking(false)}>
          <div ref={question} role="dialog" aria-modal="true" aria-labelledby="lab-ask" className="pop w-full max-w-md rounded-lg bg-surface p-5 shadow-2xl sm:p-7" data-testid="ask">
            {step > 0 && <p className="mb-1 text-sm font-semibold text-link">Step 3 of 3. Tap your guess and it starts.</p>}
            <h2 id="lab-ask" className="text-3xl sm:text-4xl">{words.ask}</h2>
            <p className="mt-2 text-muted">{vars.map((v) => `${v.name} ${show(values[v.id])}${v.unit === "°" ? "" : " "}${v.unit}`).join(", ")}</p>
            <div className="mt-5 flex flex-col gap-3">
              {bets.map((text, i) => (
                <button key={text} type="button" onClick={() => go(i - 1)} className="min-h-[58px] rounded bg-elevated px-5 text-left text-xl font-semibold hover:bg-action hover:text-onAction focus-visible:bg-action focus-visible:text-onAction">
                  {text}
                </button>
              ))}
              <button type="button" onClick={() => go(null)} className="min-h-[44px] text-muted underline underline-offset-4 hover:text-ink">I don&apos;t know, just play it</button>
            </div>
          </div>
        </div>
      )}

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

      <div ref={bar} className={`z-10 pointer-events-none absolute bottom-0 left-0 bg-gradient-to-t from-paper via-paper/90 to-transparent [&_button]:pointer-events-auto [&_input]:pointer-events-auto  pb-4 pl-4 ${equation.id === "second-law" ? "pr-32" : "pr-[5.5rem]"} pt-8 sm:pl-6 ${mode === "code" ? "right-0 max-sm:hidden sm:right-[27rem]" : "right-0"}`}>
        {done && mode === "play" && last && goal !== null && equation.id === "second-law" && (
          <PullRule box={card} key={record.tries.length} tries={record.tries} goal={goal} next={task.goals[(task.goals.indexOf(goal) + 1) % task.goals.length]} won={Boolean(won)} found={Boolean(record.rule)} onFound={() => patch({ rule: true })} />
        )}
        {done && mode === "play" && last && goal !== null && equation.id !== "second-law" && (
          <Result
            box={card}
            key={record.tries.length}
            id={equation.id}
            run={run}
            goal={goal}
            won={Boolean(won)}
            fair={fair}
            end={words.ends[where + 1]}
            compare={tried.length > 1 && (won || (earlier && nameOf(earlier.values) !== nameOf(run.values))) ? () => compare(Boolean(won)) : undefined}
            guess={bet === null ? null : { right: bet === where, text: bets?.[bet + 1] ?? "" }}
            before={earlier?.mode === "play" && changed.length === 1 && fair ? `Before, with ${show(earlier.values[changed[0]])} ${dials.find((v) => v.id === changed[0])?.unit}: ${words.read(runOf(equation.id, earlier.values))}.` : null}
          />
        )}
        <div className="mb-2 flex min-h-[2rem] flex-wrap items-end justify-between gap-x-8 gap-y-1">
          <p role="status" className="max-w-3xl text-lg max-sm:-mr-16 max-sm:text-base max-sm:leading-snug" data-testid="status">
            {playing && run.short && time >= run.short.from && run.short.rate < 0.67 && (!run.short.again || clock.replay) && <span className="text-muted">{clock.replay ? "Again, slowed down" : "Slowed down"} {Math.round(1 / run.short.rate)} times</span>}
            {said && !done && <span className="text-muted">{said}</span>}
            {done && mode !== "play" && <strong className="text-2xl font-semibold max-sm:text-lg">{said}.</strong>}
          </p>
          {task.scale && view === "3d" && (moving || (done && equation.id !== "second-law") || mode !== "play") && <Scale look={look} time={time} unit={task.unit ?? equation.unit} name={equation.result} />}
          <dl className={`flex gap-4 ${equation.id === "second-law" ? "" : "max-sm:-mr-16"} max-sm:gap-3 whitespace-nowrap font-mono max-sm:text-sm sm:gap-5 ${moving ? "" : done ? (mode === "play" ? "hidden" : "max-sm:hidden") : mode === "play" ? "hidden" : "max-sm:hidden"}`} data-testid="meters" aria-label="Measured now">
            {[...(task.timeless ? [] : [["Time", clockOf(time, run.length)]]), ...f].map(([name, value]) => (
              <div key={name} className="text-right">
                <dt className="font-sans text-xs text-muted">{name}</dt>
                <dd className="min-w-[3.6rem] sm:min-w-[4.2rem]">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        {(moving || done) && (tools || mode === "lab") && (
          <div className="flex items-center gap-3">
            <input type="range" aria-label="Moment of the run" min={0} max={run.length || 1} step={(run.length || 1) / 400} value={time} onChange={(event) => clock.seek(Number(event.target.value))} className="h-11 flex-1 cursor-pointer accent-link" />
            <button type="button" className={QUIET} aria-pressed={slow} onClick={() => clock.setSlow(!slow)}>Slow motion</button>
          </div>
        )}
        {(step === 1 || step === 2) && !asking && !moving && !done && (
          <div className="pop pointer-events-auto mb-3 flex max-w-xl flex-wrap items-center gap-x-5 gap-y-1 rounded-lg bg-surface p-4 shadow-xl max-sm:-mr-16 sm:data-[at=2]:ml-auto" data-at={step} role="status" data-testid="coach">
            <p className="min-w-0 flex-1 basis-56 text-xl"><span className="block text-sm font-semibold text-link">Step {step} of 3</span>{step === 1 ? words.set : `Now press ${task.verb}.`}</p>
            {step === 1 && <button type="button" onClick={() => setStep(2)} className="min-h-[44px] rounded bg-elevated px-5 font-semibold">Next</button>}
            <button type="button" onClick={learned} className="min-h-[44px] px-2 text-muted underline underline-offset-4 hover:text-ink">Skip</button>
          </div>
        )}
        <div className="flex gap-x-6 gap-y-2 max-sm:flex-col sm:items-end">
          <div className={`min-w-0 flex-1 transition-opacity ${moving || (done && mode === "play") ? "max-sm:hidden" : ""} ${dim(1)} ${step === 1 ? "rounded-md outline outline-2 outline-offset-4 outline-link" : ""}`}>
            {/* On a phone many dials take turns. */}
            {many && (
              <div className="mb-1 flex gap-1 sm:hidden" role="group" aria-label="What to change">
                {vars.map(({ id, symbol }) => (
                  <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`min-h-[40px] flex-1 rounded px-3 font-semibold ${tab === id ? "bg-elevated text-link" : "bg-paper/60 text-muted"}`}>
                    {symbol}
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-x-6 max-sm:flex-col">
              {vars.map((v) => (
                <div key={v.id} className={`min-w-0 flex-1 ${many && tab !== v.id ? "max-sm:hidden" : ""}`}>
                  <Dial {...v} name={mode === "code" ? v.symbol : v.name} id={`lab-${v.id}`} value={values[v.id]} onChange={(x) => change(v.id, x)} disabled={playing} />
                </div>
              ))}
            </div>
          </div>
          <div className={`flex flex-row-reverse gap-2 transition-opacity ${dim(2)}`}>
            <button type="button" onClick={done && mode === "play" ? (won ? next : again) : start} data-testid="go" className={`min-h-[56px] rounded font-semibold ${won && mode === "play" ? "bg-elevated px-6 text-xl text-ink hover:text-link max-sm:min-w-0 max-sm:flex-none max-sm:whitespace-nowrap max-sm:px-3 max-sm:text-base" : "min-w-[8.5rem] bg-action text-xl px-6 text-onAction hover:bg-actionHover max-sm:flex-1"} ${step === 2 ? "outline outline-2 outline-offset-4 outline-link" : ""}`}>
              {button}
            </button>
            {won && mode === "play" && (
              <Link href={codeOf(equation.id).href} data-testid="solve" className="pointer-events-auto inline-flex min-h-[56px] flex-col justify-center rounded bg-action px-6 max-sm:min-w-0 max-sm:text-center leading-tight text-onAction hover:bg-actionHover max-sm:flex-1 max-sm:items-center max-sm:px-3">
                <span className="text-xl font-semibold max-sm:text-base">Now solve it with code</span>
                <span className="text-sm max-sm:hidden">{codeOf(equation.id).title}</span>
              </Link>
            )}
          </div>
        </div>
        {mode === "lab" && (
          <p className="mt-1 text-lg">
            <Maths left={equation.left} right={equation.python} /> <span className="font-mono text-link" data-testid="lab-value">= {show(Math.abs(run.result) < 1e-9 ? 0 : run.result)}</span> <span className="text-muted">{equation.unit}</span>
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
