import dynamic from "next/dynamic";
import { launchLine, LINES } from "@/phi/lines";
import { level } from "@/phi/voice";
import { PhiSays, useVoice } from "@/components/Phi/Voice";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import EscapeFlat from "@/components/Flight/EscapeFlat";
import type { Pilot } from "@/components/Flight/EscapeScene";
import Rocket from "@/components/Flight/Rocket";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhi, usePhiContext, useQuill } from "@/components/Phi/PhiProvider";
import { CHAT, type Chat } from "@/investigate/chat";
import * as E from "@/investigate/escape";
import type { SkyExperiment } from "@/investigate/proposeSky";
import { panelGesture, skyGesture } from "@/investigate/quillState";
import { canDraw } from "@/labs/draw";
import type { Mark, Moment, Phase } from "@/labs/three/escape";
import { useDiscoveries } from "@/learn/discoveries";
import { climbOf, span } from "@/mission/hunt";
import Band, { type Seen } from "./Band";
import Frame, { OPTION, QUIET, useKept } from "./frame";
import Halving from "./Halving";
import TwinSky from "./TwinSky";
import { Apply, Break, Code, Million, type Show } from "./EscapeParts";
import { useGesture } from "./useGesture";

const EscapeScene = dynamic(() => import("@/components/Flight/EscapeScene"), { ssr: false });
const AskSky = dynamic(() => import("./AskSky"), { ssr: false });
const TITLE = "Escape Earth in 10 launches";
const HREF = `/investigate/${E.ID}`;
const PARTS = [
  { id: "hunt", name: "Find it" },
  { id: "million", name: "A million speeds" },
  { id: "code", name: "Teach the computer" },
  { id: "break", name: "Break it" },
  { id: "apply", name: "Use it elsewhere" },
];
interface Kept {
  hunt: E.Hunt;
  part: string;
  done: string[];
  /** The page crosses out by itself, after the learner did it rightly twice. */
  code: string;
  guess: number | null;
}
const FRESH: Kept = { hunt: E.START, part: "hunt", done: [], code: E.STARTER, guess: null };
const read = (saved: unknown): Kept => {
  const s = saved as (Partial<Kept> & { hunt?: unknown }) | null;
  if (!s) return FRESH;
  return { hunt: E.restore(s.hunt), part: PARTS.some(({ id }) => id === s.part) ? s.part! : "hunt", done: Array.isArray(s.done) ? s.done.filter((x) => PARTS.some(({ id }) => id === x)) : [], code: typeof s.code === "string" ? s.code : E.STARTER, guess: typeof s.guess === "number" ? s.guess : null };
};
const kms = (at: number) => `${E.speedOf(at).toFixed(2)} km/s`;
const whole = (x: number) => Number(x.toPrecision(3)).toLocaleString("en");
const speeds = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? "speed" : "speeds"}`;

export default function EscapeEarth() {
  const [kept, change] = useKept<Kept>(E.ID, FRESH, read);
  const { hunt, part, done } = kept;
  const { save, get } = useDiscoveries();
  const [at, setAt] = useState(150);
  const [flying, setFlying] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [wide, setWide] = useState(true);
  const [flash, setFlash] = useState(false);
  /** The last speed that was left did not escape, and the learner has seen it. */
  const [twin, setTwin] = useState<number | null>(null);
  const [chat, setChat] = useState<Chat<SkyExperiment>>({ ...CHAT, experiment: null, past: [], entries: [] });
  const [calm, setCalm] = useState(false);
  const [proof, setProof] = useState(false);
  const [code, setCode] = useState<Show | null>(null);
  const pilot = useRef<Pilot | null>(null);
  const dock = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const after = useRef<(() => void) | null>(null);
  const [room, setRoom] = useState(260);

  useEffect(() => {
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!canDraw() || ["1", "yes"].includes(localStorage.getItem("phycode-scene-2d") ?? "")) setFlat(true);
    const query = window.matchMedia("(min-width: 1024px)");
    const tell = () => setWide(query.matches);
    tell();
    query.addEventListener("change", tell);
    return () => query.removeEventListener("change", tell);
  }, []);
  useEffect(() => {
    const watch = new ResizeObserver(() => setRoom(dock.current?.offsetHeight ?? 0));
    if (dock.current) watch.observe(dock.current);
    return () => watch.disconnect();
  }, [part]);

  const open = E.openOf(hunt);
  const size = E.sizeOf(open);
  const end = E.endOf(hunt);
  const last = hunt.tries[hunt.tries.length - 1];
  const asks = E.waits(hunt);
  const left = E.leftOf(hunt);
  const lost = E.lostAt(hunt);

  /** Fly one launch. What comes after it waits for its end, or for Skip. */
  const fly = useCallback((v: number, then: () => void, quick: boolean | number = true) => {
    const land = () => {
      after.current = null;
      setFlying(null);
      setMoment(null);
      setShown(v);
      then();
    };
    if (flat || !pilot.current) return land();
    after.current = land;
    setShown(null);
    setFlying(v);
    pilot.current.play(v, quick, null);
  }, [flat]);
  const stand = useCallback((v: number | null) => {
    after.current = null;
    setFlying(null);
    setMoment(null);
    setShown(v);
    pilot.current?.show(v);
  }, []);
  const landed = useCallback(() => after.current?.(), []);
  const fail = useCallback(() => setFlat(true), []);
  // The drawing broke in the middle of a flight: its result still counts.
  useEffect(() => {
    if (flat) after.current?.();
  }, [flat]);
  // A saved hunt opens with its last launch in the sky.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || !(ready || flat)) return;
    opened.current = true;
    if (part === "hunt" && last) stand(E.speedOf(last.at));
  }, [ready, flat, last, part, stand]);

  const settle = (choice: E.Choice) => {
    const next = E.decide(hunt, choice);
    change((k) => ({ ...k, hunt: E.decide(k.hunt, choice) }));
    const [low, high] = E.openOf(next);
    setAt((x) => (choice === "claim" ? Math.max(low, high - 1) : Math.min(high, Math.max(low, x))));
    setProof(false);
  };
  const launch = () => {
    if (flying !== null || asks || end) return;
    const next = E.launch(hunt, at);
    const shot = next.tries[next.tries.length - 1];
    if (hunt.tries.length === 0) save(E.ID, { title: TITLE, href: HREF, prediction: { said: `${kms(shot.at)} would be just enough to escape`, right: shot.at === E.ANSWER }, principle: "If one speed escapes, every faster one does too. So each launch can decide about half of the speeds that are left." });
    const known = E.learned(hunt);
    fly(E.speedOf(shot.at), () => {
      // They decided this twice already, so the page repeats their own rule.
      const auto = shot.ok ? known.faster : known.slower;
      const now = auto ? E.decide(next, shot.ok ? "faster" : "slower") : next;
      change((k) => ({ ...k, hunt: now }));
      const [low, high] = E.openOf(now);
      setAt((x) => Math.min(high, Math.max(low, x)));
    }, hunt.tries.length === 0 ? false : hunt.tries.length < 3 ? 1.7 : 2.6);
  };
  const back = (n: number, asked = false) => {
    const next = E.rewind(hunt, n, asked);
    change((k) => ({ ...k, hunt: next }));
    setProof(false);
    setAt((x) => Math.min(E.openOf(next)[1], Math.max(E.openOf(next)[0], x)));
    stand(next.tries.length ? E.speedOf(next.tries[next.tries.length - 1].at) : null);
  };
  const finish = useCallback((id: string) => change((k) => (k.done.includes(id) ? k : { ...k, done: [...k.done, id] })), [change]);
  useEffect(() => {
    if (end !== "found") return;
    finish("hunt");
    save(E.ID, { title: TITLE, href: HREF, observed: `${kms(E.ANSWER)} escaped and ${kms(E.ANSWER - 1)} did not. You found that with ${hunt.tries.length} launches out of ${E.COUNT.toLocaleString("en")} speeds` });
  }, [end, finish, save, hunt.tries.length]);
  const go = (id: string) => {
    if (id === part) return;
    change((k) => ({ ...k, part: id }));
    setCode(null);
    setTwin(null);
    stand(id === "hunt" ? (last ? E.speedOf(last.at) : null) : id === "million" ? E.speedOf(E.ANSWER) : null);
    side.current?.scrollTo(0, 0);
  };

  /* What Phi may know and show. It is told the facts of the page and no conclusions. */
  const codeRun = code?.run;
  usePhiContext(useMemo(() => ({
    at: E.ID,
    seek: {
      id: "escape-earth" as const, count: E.COUNT, budget: E.BUDGET, step: 0.02, first: 0.02, unit: "km/s" as const,
      tries: hunt.tries.map((t) => ({ at: t.at, ok: t.ok })), open: E.openOf(hunt), guess: hunt.tries[0]?.at, named: done.includes("hunt") && E.sawIt(hunt) || part !== "hunt",
      ...(lost !== null ? { lost } : {}), ...(part === "code" ? { code: "whole" as const } : part === "break" ? { code: "broken" as const } : {}), ...(codeRun ? { run: codeRun } : {}),
    },
  }), [hunt, done, part, lost, codeRun]));
  const again = useRef(() => {});
  again.current = () => last && flying === null && fly(E.speedOf(last.at), () => {});
  useEffect(() => {
    const range = () => {
      document.querySelector("[data-testid=seek-range]")?.scrollIntoView({ block: "nearest" });
      setFlash(true);
      setTimeout(() => setFlash(false), 2500);
    };
    const repeat = () => again.current();
    const lines = () => document.querySelector("[data-testid=seek-code]")?.scrollIntoView({ block: "center" });
    const all = [["phi:show-range", range], ["phi:show-last", repeat], ["phi:show-code", lines]] as const;
    all.forEach(([name, f]) => window.addEventListener(name, f));
    return () => all.forEach(([name, f]) => window.removeEventListener(name, f));
  }, []);

  const seen: Seen[] = hunt.tries;
  const marks = useMemo<Mark[]>(() => {
    const list = part === "hunt" ? hunt.tries.map((t) => E.speedOf(t.at)) : code?.flown ?? [];
    return Array.from(new Set(list)).slice(-4).map((v) => ({ v, top: climbOf(v).top }));
  }, [part, hunt, code]);
  const phase: Phase = flying !== null ? "fly" : shown !== null ? "done" : "rest";
  const panel = part !== "hunt";
  const insets = useMemo(() => (panel ? (wide ? { left: 600, right: 16, top: 56, bottom: code ? 130 : 24 } : { left: 0, right: 0, top: 48, bottom: 490 }) : { left: 0, right: 0, top: wide ? 60 : phase === "rest" ? 190 : 80, bottom: phase === "rest" ? (wide ? 0 : room - 60) : room + (wide ? 30 : 0) }), [panel, wide, code, phase, room]);
  const drive = useMemo(() => ({ fly, stand }), [fly, stand]);

  const quill = useQuill();
  const came = useRef<number | null>(null);
  if (came.current === null || hunt.tries.length < came.current) came.current = hunt.tries.length;
  const [solved, setSolved] = useState<Record<string, number>>({});
  const cheer = (id: string) => setSolved((s) => ({ ...s, [id]: 1 }));
  const helped = useRef(false);
  const pose = useGesture(panel ? panelGesture(part, flying !== null, solved[part] ?? 0) : skyGesture({ flying: flying !== null, n: hunt.tries.length, asks, end, now: hunt.tries.length > came.current }));
  const [inside, setInside] = useState(false);
  const line = typeof navigator === "undefined" ? undefined : (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const alive = !quill.hidden && !calm && !flat && !chat.open && twin === null && !line?.saveData && !/2g/.test(line?.effectiveType ?? "");
  /** After a launch the talk is about this launch. Before, or while the rocket flies, it is Phi's usual panel. */
  const { open: panelOfPhi } = usePhi();
  const { speaking } = useVoice();
  /** Only right after the launch, not again when the page is opened the next day. */
  const fresh = hunt.tries.length > came.current;
  const { remarks } = quill;
  const failed = remarks && fresh && last?.choice === "slower" ? launchLine({ ok: last.ok, before: E.sizeOf(last.before), after: E.sizeOf(last.after) }) : null;
  const about = Boolean(last && !asks && flying === null && !panel);
  const talk = useCallback(() => (about ? setChat((c) => ({ ...c, open: true })) : panelOfPhi()), [about, panelOfPhi]);
  const companion = useMemo(() => (alive ? { pose, still: quill.quiet, here: setInside, tap: talk, speaks: speaking ? level : null } : null), [alive, pose, quill.quiet, talk, speaking]);
  const scene = flat ? (
    <div className={`absolute inset-0 p-4 ${panel ? "lg:pl-[600px] max-lg:pb-[490px]" : ""}`} style={panel ? undefined : { paddingBottom: room, paddingTop: 60 }}>
      <EscapeFlat marks={marks} last={shown === null ? null : { v: shown, top: climbOf(shown).top }} />
    </div>
  ) : (
    <EscapeScene dawn phase={phase} marks={marks} science={false} insets={insets} pilot={pilot} onMoment={setMoment} onEnd={landed} onReady={() => setReady(true)} onFail={fail} quill={companion} />
  );
  const fallen = last && !last.ok ? last : end ? hunt.tries.filter((t) => !t.ok).pop() : undefined;
  const known = E.learned(hunt);
  const mine = E.speedOf(at);
  const shut = useCallback(() => setChat((c) => ({ ...c, open: false })), []);

  return (
    <Frame title={TITLE} parts={PARTS} at={part} done={done} go={(id) => (setChat((c) => ({ ...c, open: false })), go(id))} still={chat.open} scene={<div className="absolute inset-0" data-testid="seek-flight">{scene}</div>}>
      {twin !== null && <TwinSky v={twin} over={Boolean(end)} room={44} calm={calm} close={() => setTwin(null)} />}
      {!quill.hidden && !chat.open && twin === null && part === "hunt" && !(alive && inside) && <button type="button" tabIndex={-1} onClick={talk} aria-label="Talk to Phi" className="absolute right-3 top-60 z-10 rounded-full sm:right-10 sm:top-40" data-testid="quill-talk"><PhiAvatar speaking={speaking} pose={pose} place="figure" size={wide ? 168 : 104} reducedMotion={calm || quill.quiet} /></button>}
      {chat.open && <AskSky v={last ? E.speedOf(last.at) : null} over={Boolean(end)} chat={chat} change={setChat} calm={calm} room={48} close={shut} />}
      {part === "hunt" ? (
        <>
          <header className="pointer-events-none relative px-4 sm:px-8">
            <h1 className={`max-w-3xl leading-none [text-shadow:0_2px_20px_rgb(4_6_10)] ${flat || hunt.tries.length || flying !== null ? "text-2xl sm:text-3xl" : "text-4xl sm:text-6xl"}`}>{TITLE}</h1>
            {!hunt.tries.length && flying === null && <p className="mt-3 max-w-md text-lg leading-snug [text-shadow:0_1px_8px_rgb(4_6_10)] sm:text-xl">Your spacecraft has 1,024 possible launch speeds. You have 10 test launches. Find the slowest speed that escapes.</p>}
          </header>
          <div className="min-h-[10rem] flex-1" />
          <div ref={dock} className="relative bg-gradient-to-t from-[#04060a] via-[#04060a]/85 via-70% to-transparent px-4 pb-3 pt-8 sm:px-8 lg:pr-28" data-testid="seek-dock">
            <div role="status" className="min-h-[3rem] text-lg leading-snug sm:text-xl" data-testid="seek-says">
              {flying !== null ? (
                <p>Launch {hunt.tries.length + (proof || end ? 0 : 1)} at {flying.toFixed(2)} km/s{moment && <span className="ml-3 font-mono text-base text-muted" aria-hidden="true">{Math.round(moment.h).toLocaleString("en")} km up, {Math.abs(moment.u).toFixed(1)} km/s{moment.pace > 1.5 && `. One second here is ${span(moment.pace)}`}</span>}</p>
              ) : asks ? (
                <Result at={last.at} />
              ) : end ? null : last ? (
                <>{failed && <PhiSays line={failed} />}<p>{last.choice === "keep-all" ? "Then all of them stay. Launch a slower one and see if it does better." : last.choice === "claim" ? `If ${kms(last.at)} is the slowest, then ${kms(last.at - 1)} must fall back. Test your claim.` : <><Short t={last} /> {failed ? null : `That launch crossed out ${speeds(E.sizeOf(last.before) - E.sizeOf(last.after))}. `}<strong className="text-link">{speeds(size)} left.</strong>{E.sizeOf(last.before) > 8 && (E.sizeOf(last.before) - E.sizeOf(last.after)) / E.sizeOf(last.before) < 0.1 && " Which launch could rule out more?"}</>}</p></>
              ) : (
                <><PhiSays line={LINES.before} /><p className="text-muted">Which speed is just enough? Move the handle to your best guess.</p></>
              )}
            </div>
            {asks && flying === null && (
              <fieldset className="mt-2" data-testid="seek-ask">
                <legend className="mb-2 text-lg font-semibold text-link sm:text-xl">{last.ok ? "Could a slower speed escape too?" : "Can any slower speed escape?"}</legend>
                <div className="grid gap-2 sm:grid-cols-[repeat(auto-fit,minmax(15rem,1fr))]">
                  {(last.ok ? ([["claim", `No. ${E.speedOf(last.at).toFixed(2)} is the slowest`], ["this-too", "Maybe. Cross out this one and all faster ones"], ["faster", "Maybe. Keep this one, cross out all faster ones"]] as const) : ([["keep-all", "Maybe. Keep them all"], ["slower", "No. Cross out this one and all slower ones"]] as const)).map(([id, text]) => (
                    <button key={id} type="button" className={OPTION} onClick={() => settle(id)} data-testid={`choice-${id}`}>{text}</button>
                  ))}
                </div>
              </fieldset>
            )}
            {end && flying === null ? (<>
              {end === "found" && fresh && !proof && <PhiSays line={LINES.found} first className="mb-1" />}
              <End hunt={hunt} end={end} proof={proof} back={back} fly={() => fly(E.speedOf(open[0]), () => setProof(true))} next={() => go("million")} />
            </>) : null}
            <div className={`mt-2 ${asks && flying === null ? "max-sm:hidden" : ""}`}><Band open={open} seen={seen} value={asks || flying !== null || end ? undefined : at} onChange={setAt} flash={flash} /></div>
            {!asks && !end && (
              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 max-sm:pr-14">
                <output className="min-w-[9ch] font-mono text-2xl text-ink sm:text-3xl" aria-live="off">{(flying ?? mine).toFixed(2)}<span className="text-base text-muted"> km/s</span></output>
                {flying === null && (
                  <span className="flex gap-1">
                    <button type="button" className={`${secondaryAction} !px-4`} disabled={at <= open[0]} onClick={() => setAt(at - 1)} aria-label="One speed slower">−</button>
                    <button type="button" className={`${secondaryAction} !px-4`} disabled={at >= open[1]} onClick={() => setAt(at + 1)} aria-label="One speed faster">+</button>
                  </span>
                )}
                {flying !== null ? (
                  <button type="button" className={secondaryAction} onClick={() => pilot.current?.skip()} data-testid="seek-skip">Skip to the result</button>
                ) : (
                  <button type="button" className={`${primaryAction} group min-w-[9rem] text-lg`} onClick={launch} disabled={!flat && !ready} data-testid="seek-launch"><Rocket />Launch</button>
                )}
                {flying === null && hunt.tries.length >= 2 && (
                  <span className="text-sm leading-tight text-muted sm:text-base" data-testid="seek-stakes">If it falls back, <b className="font-mono text-[#ef8468]">{(open[1] - at).toLocaleString("en")}</b> stay.<br />If it escapes, <b className="font-mono text-[#9cc9e4]">{(at - open[0] + 1).toLocaleString("en")}</b> stay.</span>
                )}
                <span className="ml-auto flex items-center gap-1" role="img" aria-label={`${left} of ${E.BUDGET} launches left`} data-testid="seek-left">
                  {Array.from({ length: E.BUDGET }, (_, i) => <i key={i} className={`h-5 w-2 rounded-t-full ${i < left - (flying !== null ? 1 : 0) ? "bg-link" : "bg-ink/20"}`} />)}
                  <span className="ml-2 text-muted">{left - (flying !== null ? 1 : 0)} left</span>
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3 text-sm">
              {hunt.tries.length > 0 && !asks && flying === null && !end && <button type="button" className={QUIET} onClick={() => back(hunt.tries.length - 1)} data-testid="seek-undo">Take back the last launch</button>}
              {fallen && !asks && flying === null && <button type="button" className={QUIET} onClick={() => setTwin(E.speedOf(fallen.at))} data-testid="seek-whatif">What if …?</button>}
              {last && !asks && flying === null && <button type="button" className={QUIET} onClick={() => setChat((c) => ({ ...c, open: true }))} data-testid="seek-ask-phi">Ask Phi about this launch</button>}
              {(known.slower || known.faster) && !end && !asks && flying === null && <span className="text-muted max-sm:hidden">The page now crosses out as you did.</span>}
              <details className="text-muted">
                <summary className="flex min-h-[44px] cursor-pointer items-center px-2 hover:text-link">What is true here</summary>
                <p className="max-w-3xl px-2 pb-2 text-base leading-relaxed">Paths, heights and speeds follow from the law of gravity and the energy of the launch: one push at the ground, at 45°, and no engine after it. Air, the turning Earth and the pull of the Moon are left out, and the Moon is drawn too near. The rocket and its light are drawn much too large, and the flight runs faster than in reality. The fastest speed on the list does escape, so ten launches can always be enough.
                  <button type="button" className={QUIET} onClick={() => setFlat(!flat)} data-testid="seek-flat">{flat ? "Show in 3D" : "Show in 2D"}</button></p>
              </details>
            </div>
          </div>
        </>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col max-lg:justify-end lg:flex-row lg:items-stretch">
          {code?.band && part === "code" && <div className="pointer-events-none px-4 pb-1 lg:hidden"><Band open={code.band.open} seen={code.band.seen} ends={code.band.ends} testId="seek-code-range-small" /></div>}
          <div ref={side} className="relative overflow-y-auto bg-[#0f110b]/[0.95] px-4 pb-24 pt-4 max-lg:h-[62%] max-lg:border-t max-lg:border-line sm:px-8 lg:w-[600px] lg:border-r lg:border-line" data-testid="seek-panel">
            {part === "million" && <Million guess={kept.guess} setGuess={(guess) => change((k) => ({ ...k, guess }))} onDone={() => finish("million")} next={() => go("code")} />}
            {part === "code" && <Code text={kept.code} setText={(text) => change((k) => ({ ...k, code: text }))} drive={drive} show={setCode} mine={end === "found" ? hunt.tries.length : null} onHint={(whole) => (helped.current = true, save(E.ID, whole ? { title: TITLE, href: HREF, solution: true } : { title: TITLE, href: HREF, moreHints: 1 }))} onWrong={(what, code) => save(E.ID, { title: TITLE, href: HREF, mistake: { what, code } })} onRight={(fixed) => (finish("code"), !helped.current && cheer("code"), save(E.ID, { title: TITLE, href: HREF, mistake: get(E.ID)?.mistake ? { ...get(E.ID)!.mistake!, fixed } : undefined }))} next={() => go("break")} />}
            {part === "break" && <Break drive={drive} show={setCode} onDone={() => (finish("break"), cheer("break"))} next={() => go("apply")} />}
            {part === "apply" && <Apply hunt={hunt} onHint={() => save(E.ID, { title: TITLE, href: HREF, moreHints: 1 })} onDone={(alone) => (finish("apply"), alone && cheer("apply"), save(E.ID, { title: TITLE, href: HREF, transfer: { right: true, alone, at: Date.now() }, finished: Date.now() }))} />}
          </div>
          {code && part !== "million" && (
            <div className="pointer-events-none hidden min-w-0 flex-1 flex-col justify-end bg-gradient-to-t from-[#04060a] via-transparent to-transparent px-8 pb-4 lg:flex">
              {code.band && <Band open={code.band.open} seen={code.band.seen} ends={code.band.ends} testId="seek-code-range" />}
            </div>
          )}
        </div>
      )}
    </Frame>
  );
}

/** What one launch showed, with its numbers. */
const Result: React.FC<{ at: number }> = ({ at }) => {
  const c = climbOf(E.speedOf(at));
  return c.bound ? (
    <p><strong className="text-[#ef8468]">{kms(at)} falls back.</strong> {c.top > 30000 ? `It leaves the picture and climbs to ${whole(c.top)} km. But gravity never lets go: after ${span(c.backTime)} it is back.` : `It climbed to ${whole(c.top)} km, then gravity won.`}</p>
  ) : (
    <p><strong className="text-[#9cc9e4]">{kms(at)} escapes.</strong> Far away it still flies at {c.left.toFixed(1)} km/s. That is {E.energyOf(c.left).toFixed(1)} MJ for every kilogram that it did not need.</p>
  );
};
const Short: React.FC<{ t: E.Try }> = ({ t }) => <strong className={t.ok ? "text-[#9cc9e4]" : "text-[#ef8468]"}>{kms(t.at)} {t.ok ? "escapes" : "falls back"}.</strong>;

/** The end of a hunt: what the learner's own launches did to the number of speeds. */
const End: React.FC<{ hunt: E.Hunt; end: "found" | "lost" | "spent"; proof: boolean; back: (n: number, asked?: boolean) => void; fly: () => void; next: () => void }> = ({ hunt, end, proof, back, fly, next }) => {
  const open = E.openOf(hunt);
  const size = E.sizeOf(open);
  const lost = E.lostAt(hunt);
  const saw = E.sawIt(hunt);
  const all = E.sizes(hunt);
  return (
    <div className="grid items-end gap-x-10 gap-y-3 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,30rem)]" data-testid="seek-end" data-end={end}>
      <div className="space-y-2">
        {end === "found" ? (
          <>
            <p className="text-2xl leading-tight sm:text-3xl">{hunt.tries.some((t) => t.at === E.ANSWER) ? `${kms(E.ANSWER)}. You are out.` : `One speed remains: ${kms(E.ANSWER)}. You never had to launch it.`}</p>
            <p className="text-lg leading-snug">{kms(E.ANSWER - 1)} falls back, and {kms(E.ANSWER)} never does. You needed {hunt.tries.length} {hunt.tries.length === 1 ? "launch" : "launches"} for 1,024 speeds.</p>
            {saw ? (
              <p className="text-lg leading-snug" data-testid="seek-named">Again and again you cut what was left in half. <strong className="text-link">You just discovered binary search.</strong></p>
            ) : (
              <p className="text-lg leading-snug" data-testid="seek-lucky">Would your way work for any answer? Look at the dashed line: some launches cross out half of the speeds, whatever happens. Which ones are those?</p>
            )}
          </>
        ) : end === "spent" ? (
          <>
            <p className="text-2xl leading-tight sm:text-3xl">No launches left, and {speeds(size)} still open.</p>
            {saw ? (
              <p className="text-lg leading-snug" data-testid="seek-named">So close. You cut the speeds in half again and again, and <strong className="text-link">that is called binary search.</strong> Ten launches are just enough if every one of them halves what is left. Where does your line leave the dashed one?</p>
            ) : (
              <p className="text-lg leading-snug">The dashed line crosses out half of the speeds with every launch. Where does your line first fall behind? Go back to that launch.</p>
            )}
          </>
        ) : !proof && size === 1 ? (
          <p className="text-2xl leading-tight sm:text-3xl">One speed is left: {kms(open[0])}. Is it the one?</p>
        ) : (
          <>
            <p className="text-2xl leading-tight sm:text-3xl">{size ? `${kms(open[0])} falls back.` : "No speed is left."}</p>
            <p className="text-lg leading-snug">The answer was on your list, and then it was crossed out. After launch {(lost ?? 0) + 1}, at {kms(hunt.tries[lost ?? 0].at)}, you also threw away a speed that had just escaped.</p>
          </>
        )}
        <div className="flex flex-wrap gap-3 pt-1 max-sm:pr-14">
          {end === "found" && <button type="button" className={saw ? primaryAction : secondaryAction} onClick={next} data-testid="seek-next">What if there were a million speeds?</button>}
          {end === "lost" && !proof && size === 1 && <button type="button" className={primaryAction} onClick={fly} data-testid="seek-prove">Launch it</button>}
          {end === "lost" && (proof || !size) && <button type="button" className={primaryAction} onClick={() => back(lost ?? 0, true)} data-testid="seek-rewind">Rewind to launch {(lost ?? 0) + 1}</button>}
          {(end !== "lost" || proof || !size) && <button type="button" className={end === "spent" || (end === "found" && !saw) ? primaryAction : secondaryAction} onClick={() => back(0)} data-testid="seek-again">Start again</button>}
          {end === "spent" && <button type="button" className={secondaryAction} onClick={next}>Go on without it</button>}
        </div>
      </div>
      <Halving sizes={all} back={back} />
    </div>
  );
};
