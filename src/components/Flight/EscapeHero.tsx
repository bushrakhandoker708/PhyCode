import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import FittedName from "@/components/Brand/FittedName";
import { problem } from "@/problems/catalog";
import { recommend } from "@/problems/mistakes";
import { useProblems } from "@/problems/store";
import type { Mark, Moment, Phase } from "@/labs/three/escape";
import { LaunchSound } from "@/labs/launchSound";
import { climbOf, found, halvedInARow, leftOf, lesson, moments, over, rangeOf, span, START, story, why, widthOf, type Hunt } from "@/mission/hunt";
import Energy from "./Energy";
import EscapeFlat from "./EscapeFlat";
import type { Pilot } from "./EscapeScene";
import FirstLaunch from "./FirstLaunch";

const EscapeScene = dynamic(() => import("./EscapeScene"), { ssr: false });
const NONE = { left: 0, right: 0, top: 0, bottom: 0 };
const SMALL = "inline-flex min-h-[44px] items-center px-2 text-muted underline-offset-4 hover:text-link hover:underline";
const FLAT = "phycode-scene-2d";
const SCIENCE = "phycode-science-view";
const PICTURES = [["", "Automatic"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]] as const;
const keep = (name: string, value: string) => {
  try {
    localStorage.setItem(name, value);
  } catch {}
};
const speed = (v: number) => v.toFixed(1);

/** The range that is still open, on a line from 0 to 20 km/s. */
const Range: React.FC<{ hunt: Hunt }> = ({ hunt }) => {
  const [low, high] = rangeOf(hunt);
  const part = (v: number) => `${((v - START.low) / (START.high - START.low)) * 100}%`;
  return (
    <div className="relative mt-3 h-2 rounded-full bg-ink/15" aria-hidden="true">
      <div className="absolute inset-y-0 rounded-full bg-action transition-all duration-700 motion-reduce:transition-none" style={{ left: part(low), width: `max(4px, ${((high - low) / (START.high - START.low)) * 100}%)` }} />
      {hunt.shots.map((s, i) => (
        <i key={i} className={`absolute -top-1 h-4 w-0.5 ${s.escaped ? "bg-ink" : "bg-ink/50"}`} style={{ left: part(s.v) }} />
      ))}
    </div>
  );
};

/** The full-width opening of the home page: the Earth, and an investigation with eight launches. */
export default function EscapeHero({ name, guest = false, hunt, shoot, again, begin = "/problems" }: { name: string; guest?: boolean; hunt: Hunt; shoot: (v: number) => void; again: () => void; begin?: string }) {
  const [open, setOpen] = useState(false);
  // Someone who left a mistake behind, or has a follow-up waiting, gets that as the first thing to do.
  const { data, ready: known } = useProblems();
  const next = known ? recommend(data, (id) => problem(id)?.title) : null;
  const [free, setFree] = useState(false);
  const [v, setV] = useState(5);
  const [flying, setFlying] = useState<number | null>(null);
  /** The launch whose result is on the page. */
  const [shown, setShown] = useState<number | null>(null);
  const [tries, setTries] = useState<Mark[]>([]);
  const [moment, setMoment] = useState<Moment | null>(null);
  const [ready, setReady] = useState(false);
  const [flat, setFlat] = useState(false);
  const [broken, setBroken] = useState(false);
  const [wide, setWide] = useState(true);
  const [science, setScience] = useState(false);
  const [loud, setLoud] = useState(false);
  const [picture, setPicture] = useState("");
  /** Watching a launch again counts for nothing. */
  const again2 = useRef(false);
  const sound = useRef<LaunchSound | null>(null);
  useEffect(() => () => sound.current?.dispose(), []);
  /** A visitor's first screen can be played before anything is opened. Those launches are not part of the investigation. */
  const first = guest && !open && known && !next;
  const [taste, setTaste] = useState<Mark[]>([]);
  /** The visitor ran the code once. Before that, Run is the only strong button. */
  const [tried, setTried] = useState(false);
  const tell = useCallback(() => setTried(true), []);
  const openHunt = () => (setOpen(true), setFlying(null), setMoment(null), setShown(null));
  const landed = first && tried && shown !== null;
  const words = useRef<HTMLDivElement>(null);
  /** On a phone the rocket flies between the headline and the code. */
  const gap = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ left: 0, top: 0, bottom: 0 });
  useEffect(() => {
    const box = words.current;
    if (!box || !first) return;
    const watch = new ResizeObserver(() => {
      const [all, hole] = [box.closest("section")!.getBoundingClientRect(), gap.current?.getBoundingClientRect()];
      setRoom({ left: box.offsetLeft + box.offsetWidth, top: hole ? hole.top - all.top : 0, bottom: hole ? all.bottom - hole.bottom : 0 });
    });
    watch.observe(box);
    return () => watch.disconnect();
  }, [first]);
  const pilot = useRef<Pilot | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const middle = useRef<HTMLDivElement>(null);
  // A new result starts at its first line.
  useEffect(() => void middle.current?.scrollTo(0, 0), [shown, flying]);
  const [height, setHeight] = useState(330);

  useEffect(() => {
    try {
      setFlat(localStorage.getItem(FLAT) === "1");
      setScience(localStorage.getItem(SCIENCE) === "1");
      setPicture(localStorage.getItem("phycode-picture") ?? "");
    } catch {}
    const query = window.matchMedia("(min-width: 1024px)");
    const tell = () => setWide(query.matches);
    tell();
    query.addEventListener("change", tell);
    return () => query.removeEventListener("change", tell);
  }, []);
  useEffect(() => {
    const box = panel.current;
    if (!box) return;
    const watch = new ResizeObserver(() => setHeight(box.offsetHeight));
    watch.observe(box);
    return () => watch.disconnect();
  }, [open]);

  const two = flat || broken;
  const marks = useMemo<Mark[]>(() => {
    const list = first ? taste : free ? tries : hunt.shots.map((s) => ({ v: s.v, top: climbOf(s.v).top }));
    return list.filter((m, i) => list.findIndex((other) => other.v === m.v) === i);
  }, [first, taste, free, tries, hunt]);
  /** A first visitor sees one launch at a time, without the paths of the ones before. */
  const drawn = useMemo(() => (first ? marks.filter((m) => m.v === shown) : marks), [first, marks, shown]);
  const phase: Phase = !open && !first ? "rest" : flying !== null ? "fly" : shown !== null ? "done" : "aim";
  const insets = useMemo(() => (first ? (wide ? { left: room.left, right: 24, top: 24, bottom: 24 } : { left: 0, right: 0, top: room.top, bottom: room.bottom }) : !open ? NONE : wide ? { left: 460, right: 24, top: 24, bottom: 24 } : { left: 0, right: 0, top: 12, bottom: height + 12 }), [first, room, open, wide, height]);

  const land = useCallback(
    (at: number) => {
      setFlying(null);
      setMoment(null);
      setShown(at);
      sound.current?.end(!climbOf(at).bound);
      if (again2.current) return void (again2.current = false);
      if (first) setTaste((t) => [...t.slice(-3), { v: at, top: climbOf(at).top }]);
      else if (free) setTries((t) => [...t.slice(-7), { v: at, top: climbOf(at).top }]);
      else shoot(at);
    },
    [first, free, shoot],
  );
  const finished = !free && over(hunt);
  const launch = () => {
    if (flying !== null || finished) return;
    const at = Math.round(v * 10) / 10;
    setShown(null);
    if (two || at <= 0 || !pilot.current) return land(at);
    fly(at);
  };
  const fly = (at: number) => {
    const last = marks.filter((m) => m.v !== at).at(-1);
    setShown(null);
    setFlying(at);
    sound.current?.launch(at);
    pilot.current?.play(at, marks.length > 0, last && !first ? last.v : null);
  };
  const taster = (at: number) => {
    if (two || at <= 0 || !pilot.current) return land(at);
    fly(at);
  };
  const replay = () => {
    if (shown === null || two || !pilot.current) return;
    again2.current = true;
    fly(shown);
  };
  const hear = () => {
    sound.current ??= new LaunchSound();
    sound.current.turn(!loud);
    setLoud(!loud);
  };
  const tellMoment = useCallback((m: Moment) => {
    setMoment(m);
    sound.current?.height(m.h, Math.abs(m.u));
  }, []);
  const fail = useCallback(() => setBroken(true), []);
  // The drawing broke in the middle of a flight: its result still counts.
  useEffect(() => {
    if (two && flying !== null) land(flying);
  }, [two, flying, land]);
  const toggle = () => {
    setFlat(!flat);
    try {
      localStorage.setItem(FLAT, flat ? "0" : "1");
    } catch {}
  };
  const restart = () => {
    again();
    setShown(null);
    setV(5);
  };
  const switchTo = (next: boolean) => {
    setFree(next);
    setShown(null);
  };

  const [low, high] = rangeOf(hunt);
  const won = found(hunt);
  const halved = halvedInARow(hunt);
  const failed = hunt.shots.some((s) => !s.escaped);
  const escaped = hunt.shots.some((s) => s.escaped);

  return (
    <section className="relative isolate overflow-hidden bg-[#04060a] text-ink" style={first && !wide ? { minHeight: "calc(100svh - 81px)" } : { height: "max(620px, calc(100svh - 81px))" }} aria-labelledby="hero" data-testid="observatory" data-phase={phase}>
      {two ? (
        <div className={`absolute inset-0 ${open ? "lg:pl-[460px] max-lg:pb-[24rem]" : "lg:pl-[45%] max-lg:pt-[24rem]"} p-6`}>
          <EscapeFlat marks={open || first ? drawn : []} last={shown === null ? null : { v: shown, top: climbOf(shown).top }} />
        </div>
      ) : (
        <EscapeScene dawn={guest} phase={phase} marks={drawn} science={science} insets={insets} pilot={pilot} onMoment={tellMoment} onEnd={() => flying !== null && land(flying)} onReady={() => setReady(true)} onFail={fail} />
      )}

      {first && <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgb(4_6_10/0.8)_10%,rgb(4_6_10/0)_32%,rgb(4_6_10/0)_50%,rgb(4_6_10/0.9)_72%)] lg:bg-[linear-gradient(90deg,rgb(4_6_10/0.92),rgb(4_6_10/0.86)_16%,rgb(4_6_10/0.68)_30%,rgb(4_6_10/0.36)_44%,rgb(4_6_10/0.1)_56%,rgb(4_6_10/0)_64%)]" />}
      {!open ? (
        <div className="pointer-events-none relative flex h-full flex-col px-5 py-8 sm:px-10 lg:justify-center xl:px-14">
          <div ref={words} className="pointer-events-auto max-w-xl">
            <p className={`text-sm font-semibold uppercase tracking-[0.2em] text-link ${first ? "max-lg:hidden" : ""}`}>{next ? "Your next step" : guest ? "Learn to code with real physics" : "The computational physics laboratory"}</p>
            <h1 id="hero" className={first ? "lg:mt-4" : "mt-4"}>
              {name && <span className="mb-3 flex items-baseline gap-1.5 font-sans text-lg leading-tight text-muted">Hello, <em className="min-w-0 flex-1 not-italic [container-type:inline-size]"><FittedName name={name} /></em></span>}
              <span className={`block leading-[0.98] ${next ? "text-[clamp(2.25rem,4.4vw,4rem)]" : "text-[clamp(2.75rem,6vw,5.5rem)]"}`}>{next ? { "follow-up": "Ready for a new one?", due: "Can you do it alone now?", repair: "One test still fails", soon: "Ready for a new one?" }[next.kind] : "Can your code escape Earth?"}</span>
            </h1>
            <p className={`max-w-md text-lg leading-relaxed ${first ? "mt-3 lg:mt-5" : "mt-5"}`} data-testid="home-next">{next ? next.text : guest ? "Change the number. The rocket obeys." : "Discover the mathematics behind motion. Write an algorithm, launch a spacecraft and watch the consequences of every decision."}</p>
            {first && <div ref={gap} className="h-[clamp(14rem,34svh,20rem)] lg:hidden" />}
            {first && <FirstLaunch ready={two || ready} flying={flying} moment={moment} shown={shown} launch={taster} onTry={tell} skip={() => pilot.current?.skip()} calm={landed} hunt={openHunt} />}
            <div className={`${guest ? "mt-5" : "mt-8"} flex flex-wrap gap-3`}>
              {next && <Link href={next.href} className={`${primaryAction} text-lg`} data-testid="home-next-go">{next.label} →</Link>}
              {first ? (
                <Link href={begin} className={`${landed ? primaryAction : secondaryAction} text-lg`} data-testid="hero-begin">Start experimenting →</Link>
              ) : (
                <button type="button" className={`${next ? secondaryAction : primaryAction} text-lg`} onClick={openHunt} data-testid="observatory-main">
                  {next ? "Escape from Earth" : hunt.shots.length ? "Continue the mission →" : "Start the mission →"}
                </button>
              )}
              {!next && !guest && (
                <Link href="/problems" className={`${secondaryAction} text-lg`}>
                  Explore problems
                </Link>
              )}
            </div>
            {guest && (
              <p className={first ? "mt-3 text-ink" : "mt-4 w-fit rounded bg-[#04060a]/75 py-1 text-ink max-lg:px-2"}>
                No account required. Progress saved on this device.
                <span className="block">
                  See <Link href="/problems" className="text-ink underline decoration-action underline-offset-4 hover:text-link">all problems</Link> or take the{" "}
                  <Link href="/demo" className="text-ink underline decoration-action underline-offset-4 hover:text-link" data-testid="hero-demo">90-second tour</Link>.
                </span>
              </p>
            )}
          </div>
        </div>
      ) : (
        <div ref={panel} className="absolute inset-x-0 bottom-0 flex max-h-[66%] flex-col border-line bg-paper/85 px-4 pb-3 pt-3 backdrop-blur-md max-lg:border-t sm:p-6 lg:inset-y-0 lg:right-auto lg:max-h-none lg:w-[440px] lg:justify-center lg:border-r">
          <h1 id="hero" className="font-heading text-xl leading-tight lg:text-3xl">{free ? "Free play" : "Find the slowest launch that escapes Earth"}</h1>
          <p className="mt-1 text-muted max-lg:text-sm">{free ? "Launch as often as you like. Nothing is counted." : `You have ${START.launches} launches. Get within ${START.within} km/s.`}</p>

          {!free && (
            <div className="mt-2 pb-2 lg:mt-3" data-testid="hunt">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono text-lg" data-testid="hunt-range">
                  {speed(low)} to {speed(high)} km/s
                </p>
                <p className="text-muted" data-testid="hunt-left">
                  {leftOf(hunt)} {leftOf(hunt) === 1 ? "launch" : "launches"} left
                </p>
              </div>
              <Range hunt={hunt} />
              <dl className="mt-3 hidden lg:grid grid-cols-3 gap-2 text-sm">
                <div><dt className="text-muted">Fastest that fell back</dt><dd className="font-mono text-base">{failed ? speed(low) : "none yet"}</dd></div>
                <div><dt className="text-muted">Slowest that escaped</dt><dd className="font-mono text-base">{escaped ? speed(high) : "none yet"}</dd></div>
                <div><dt className="text-muted">Still open</dt><dd className="font-mono text-base" data-testid="hunt-open">{speed(widthOf([low, high]))} km/s</dd></div>
              </dl>
            </div>
          )}

          {/* Only the middle scrolls: the range above and the launch below always stay in view. */}
          <div ref={middle} className="-mx-2 min-h-0 shrink overflow-y-auto px-2" data-testid="hunt-middle">
          <div className="mt-1 min-h-[3.5rem] lg:mt-2 lg:min-h-[5.5rem]" role="status" data-testid="observatory-outcome">
            {flying !== null ? (
              <>
                <p className="text-lg">Launched at {speed(flying)} km/s…</p>
                {moment && (
                  <p className="mt-1 font-mono text-sm text-muted" aria-hidden="true" data-testid="hunt-live">
                    {Math.round(moment.h).toLocaleString("en")} km up · {Math.abs(moment.u).toFixed(1)} km/s {moment.u < 0 ? "down" : "up"}
                    {moment.pace > 1.5 && <span className="block">1 second here is {span(moment.pace)} of flight</span>}
                  </p>
                )}
              </>
            ) : shown !== null ? (
              <>
                <p className="text-lg leading-snug max-lg:text-base">{story(shown)}</p>
                {!free && <p className="mt-1 leading-snug text-link lg:mt-2">{lesson(hunt)}</p>}
              </>
            ) : (
              <p className="text-lg leading-snug">{hunt.shots.length && !free ? "Your earlier launches are kept. Choose the next speed." : "Choose a speed and launch. One push at 45°, then only gravity."}</p>
            )}
          </div>

          {flying !== null && science && wide && <div className="mb-3"><Energy v={flying} h={moment?.h ?? 0} /></div>}
          {shown !== null && shown > 0 && (
            <div className="mb-2 flex flex-wrap items-start gap-x-3">
              {!two && <button type="button" className={SMALL} onClick={replay} data-testid="hunt-replay">Watch again</button>}
              <details className="min-w-0 open:basis-full" data-testid="hunt-why">
                <summary className="flex min-h-[44px] cursor-pointer items-center px-2 text-muted hover:text-link">{climbOf(shown).bound ? "Why did it come back?" : "Why did it not come back?"}</summary>
                <div className="space-y-3 px-2 pb-3">
                  <p className="leading-snug">{why(shown)}</p>
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-muted"><th scope="col" className="font-normal">Height</th><th scope="col" className="font-normal">Speed left</th><th scope="col" className="font-normal">Gravity</th></tr></thead>
                    <tbody className="font-mono">
                      {moments(shown).map((m) => (
                        <tr key={m.h} className="border-t border-line"><td className="py-0.5">{m.h ? `${Number(m.h.toPrecision(3)).toLocaleString("en")} km` : "ground"}</td><td>{m.u.toFixed(1)} km/s</td><td>{m.g < 0.1 ? m.g.toFixed(3) : m.g.toFixed(1)} m/s²</td></tr>
                      ))}
                    </tbody>
                  </table>
                  <Energy v={shown} h={null} />
                </div>
              </details>
            </div>
          )}

          {!free && (won ? halved >= 2 : halved >= 3) && flying === null && (
            <p className="my-3 border-l-2 border-action pl-3 leading-snug" data-testid="hunt-halving">You&apos;ve started eliminating half the remaining possibilities. Computer scientists call this binary search.
              {science && <code className="mt-2 block whitespace-pre font-mono text-sm text-muted">{`low, high = ${speed(low)}, ${speed(high)}\nspeed = (low + high) / 2`}</code>}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-2 text-sm lg:mt-3">
            <div className="flex rounded border border-line" role="group" aria-label="View">
              {([[false, "Cinematic"], [true, "Scientific"]] as const).map(([value, title]) => (
                <button key={title} type="button" className="min-h-[44px] px-3 text-muted hover:text-link aria-pressed:bg-elevated aria-pressed:text-link" aria-pressed={science === value} onClick={() => { setScience(value); keep(SCIENCE, value ? "1" : "0"); }} data-testid={`view-${title.toLowerCase()}`}>{title}</button>
              ))}
            </div>
            <button type="button" className={SMALL} aria-pressed={loud} onClick={hear} data-testid="hunt-sound">{loud ? "Mute" : "Sound on"}</button>
            <button type="button" className={SMALL} disabled={flying !== null} onClick={() => { setOpen(false); setShown(null); }}>Close</button>
          </div>
          <details className="text-sm text-muted" data-testid="hunt-more">
            <summary className="flex min-h-[44px] cursor-pointer items-center px-2">Free play, picture, and what is true here</summary>
            <div className="flex flex-wrap items-center gap-x-3">
              <button type="button" className={SMALL} disabled={flying !== null} onClick={() => switchTo(!free)} data-testid="hunt-free">{free ? "Back to the investigation" : "Free play"}</button>
              {!broken && <button type="button" className={SMALL} onClick={toggle} data-testid="hunt-flat">{flat ? "Show in 3D" : "Show in 2D"}</button>}
              {!two && (
                <label className="flex min-h-[44px] items-center gap-2 px-2">Picture
                  <select className="min-h-[36px] rounded border border-line bg-surface px-2 text-ink" value={picture} onChange={(e) => { setPicture(e.target.value); pilot.current?.quality((e.target.value || null) as "high" | "medium" | "low" | null); }} data-testid="hunt-picture">
                    {PICTURES.map(([value, title]) => <option key={value} value={value}>{title}</option>)}
                  </select>
                </label>
              )}
            </div>
            <p className="px-2 pb-2 leading-relaxed">Heights, speeds and times come from the law of gravity. All the speed is given in one push at the ground, tilted by 45° as in the mission. How high it climbs depends on that angle, but the speed that escapes does not. No engine burns on the way, the path is a curve that gravity alone draws. The upright start is only drawn: real rockets leave their pad that way. Air, the turning Earth, the Moon and fuel are left out. The rocket near the ground and the light that marks it far away are drawn much too large. Flight time runs faster, as shown. The sound is made up, and it fades with the air.</p>
          </details>
          </div>

          {finished ? (
            <div className="mt-1 shrink-0 border-t border-line pt-3" data-testid="hunt-end">
              <p className="text-lg leading-snug">
                {won ? `You found it: ${speed(high)} km/s escapes and ${speed(low)} km/s does not. It took ${hunt.shots.length} launches.` : `No launches left. The range is still ${speed(widthOf([low, high]))} km/s wide. Next time, ask: which speed splits what is left into two equal parts?`}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3 max-lg:pr-16">
                {won && <Link href="/mission/escape-from-earth?step=code" className={primaryAction} data-testid="hunt-code">Now write it in Python →</Link>}
                <button type="button" className={won ? secondaryAction : primaryAction} onClick={restart} data-testid="hunt-again">{won ? "Play again" : "Try again"}</button>
              </div>
            </div>
          ) : (
            <div className="mt-1 shrink-0 border-t border-line pt-2">
              <label htmlFor="observatory-speed" className="flex items-baseline justify-between gap-3">
                <span className="text-muted">Launch speed</span>
                <output className="font-mono text-2xl">{speed(v)} km/s</output>
              </label>
              <input id="observatory-speed" type="range" min={START.low} max={START.high} step={0.1} value={v} disabled={flying !== null} onChange={(e) => setV(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${(v / START.high) * 100}%` }} aria-valuetext={`${speed(v)} kilometres per second`} data-testid="observatory-speed" />
              <div className="mt-1 flex items-center gap-2 max-lg:pr-16">
                <button type="button" className={secondaryAction} disabled={flying !== null} onClick={() => setV((x) => Math.max(START.low, Math.round(x * 10 - 1) / 10))} aria-label="0.1 km/s slower">−</button>
                <button type="button" className={secondaryAction} disabled={flying !== null} onClick={() => setV((x) => Math.min(START.high, Math.round(x * 10 + 1) / 10))} aria-label="0.1 km/s faster">+</button>
                {flying !== null ? (
                  <button type="button" className={`${secondaryAction} flex-1`} onClick={() => pilot.current?.skip()} data-testid="hunt-skip">Skip to the result</button>
                ) : (
                  <button type="button" className={`${primaryAction} flex-1`} onClick={launch} disabled={!two && !ready} data-testid="observatory-launch">Launch</button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
