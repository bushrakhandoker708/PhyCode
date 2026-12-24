import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import BrakeFlat from "@/components/Labs/BrakeFlat";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { brakeRun, REACTION } from "@/labs/brake";
import { Clock } from "@/labs/clock";
import { canDraw } from "@/labs/draw";
import type { Look } from "@/labs/three/world";
import { runMission } from "@/mission/run";

const View3D = dynamic(() => import("@/components/Labs/View3D"), { ssr: false });
/** The first test of the braking problem: 72 km/h, a barrier at 60 m, brakes of 8 m/s². */
export const DRIVE = { v: 20, D: 60, a: 8 };
const HEAD = "def latest_brake(v, D, a):\n    stopping = v * v / (2 * a)\n";
export const LINES = { wrong: "    return (D - stopping) / v", right: `    return (D - stopping) / v - ${REACTION}` };
/** What the two lines return for this drive. Python works it out again in the browser. */
export const WAITS = { wrong: (DRIVE.D - DRIVE.v ** 2 / (2 * DRIVE.a)) / DRIVE.v, right: (DRIVE.D - DRIVE.v ** 2 / (2 * DRIVE.a)) / DRIVE.v - REACTION };
const INSETS = { top: 12, right: 0, bottom: 12, left: 0 };
const TELL = { change: () => {}, guess: () => {}, guess2: () => {}, goal: () => {} };
const LINK = "inline-flex min-h-[44px] items-center text-muted underline-offset-4 hover:text-link hover:underline";

/** One wrong line, the crash that it causes, and the same car with the line repaired. It is the replay of the braking problem, not a film. */
const BrakeStory: React.FC<{ write: string }> = ({ write }) => {
  const [fixed, setFixed] = useState(false);
  const which = fixed ? "right" : "wrong";
  const [wait, setWait] = useState(WAITS.wrong);
  const run = useMemo(() => brakeRun({ ...DRIVE, wait }), [wait]);
  const [clock] = useState(() => new Clock());
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [done, setDone] = useState(false);
  const [flat, setFlat] = useState(false);
  /** The 3D world opens a little before it comes into view, and plays once it can be seen. */
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef(null);
  const calm = useRef(false);
  const look: Look = useMemo(() => ({ values: run.values, run, guess: null, pair: [null, null], goal: null, within: 0, before: [], open: done, arrows: false, camera: "auto", other: null }), [run, done]);

  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    try {
      setFlat(["yes", "1"].includes(localStorage.getItem("phycode-scene-2d") ?? "") || !canDraw());
    } catch {}
    const element = box.current;
    if (!element) return;
    const early = new IntersectionObserver(([entry]) => entry.isIntersecting && (setNear(true), early.disconnect()), { rootMargin: "500px" });
    const now = new IntersectionObserver(([entry]) => {
      setSeen(entry.isIntersecting);
      if (!entry.isIntersecting) clock.pause();
    }, { threshold: 0.5 });
    early.observe(element);
    now.observe(element);
    return () => (early.disconnect(), now.disconnect());
  }, [clock]);
  useEffect(() => {
    const off = [clock.listen((c) => (setTime(c.time), setPlaying(c.playing))), clock.onEnd(() => setDone(true))];
    return () => (off.forEach((f) => f()), clock.stop());
  }, [clock]);

  // A new run is shown from its start, as soon as the world is open and in view.
  const begun = useRef<typeof run | null>(null);
  useEffect(() => {
    setDone(false);
    clock.set(run.length);
    clock.seek(0);
  }, [clock, run]);
  useEffect(() => {
    if (!seen || begun.current === run) return;
    const begin = () => {
      begun.current = run;
      if (calm.current) clock.finish();
      else clock.play(0);
    };
    if (flat) return begin();
    const look = setInterval(() => box.current?.querySelector('[data-ready="true"]') && (clearInterval(look), begin()), 120);
    return () => clearInterval(look);
  }, [seen, run, flat, clock]);

  const change = async (next: boolean) => {
    setFixed(next);
    // On a phone the picture stands below the code.
    box.current?.scrollIntoView({ block: "nearest", behavior: calm.current ? "auto" : "smooth" });
    const name = next ? "right" : "wrong";
    const { results } = await runMission<{ results?: { result?: unknown }[] }>(`${HEAD}${LINES[name]}\n`, "latest_brake", [{ args: [DRIVE.v, DRIVE.D, DRIVE.a] }]);
    const got = results?.[0]?.result;
    setWait(typeof got === "number" ? got : WAITS[name]);
  };
  const end = run.touch ? `The car hits the barrier at ${(run.touch.v * 3.6).toFixed(1)} km/h.` : "The car stops just before the barrier.";
  const over = done || time >= (run.touch?.t ?? run.length);
  return (
    <section className="grid items-center gap-x-12 gap-y-8 px-5 sm:px-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] xl:px-14" aria-labelledby="brake-title" data-testid="brake-story" data-fixed={fixed}>
      <div className="lg:order-first">
        <h2 id="brake-title" className="text-4xl leading-tight sm:text-5xl">{fixed ? "One line later, it stops." : "One line is wrong."}</h2>
        <p className="mt-3 max-w-md text-lg leading-relaxed">{fixed ? `The driver needs ${REACTION} s to react. Now the code knows.` : `How long can this driver wait before braking? The code forgets that a driver needs ${REACTION} s to react.`}</p>
        <pre className="mt-6 overflow-x-auto rounded-lg border border-line bg-paper/80 py-4 font-mono text-sm leading-7 sm:text-base sm:leading-8" data-testid="brake-code">
          <code>
            {HEAD.trimEnd().split("\n").map((line) => <span key={line} className="block px-4">{line}</span>)}
            <span className={`block border-l-4 pl-3 pr-4 ${fixed ? "border-success bg-success/10" : "border-[#d9684a] bg-[#d9684a]/15"}`}>
              {fixed ? <>{LINES.wrong}<strong className="text-link"> - {REACTION}</strong></> : LINES.wrong}
              <span className="sr-only">{fixed ? " (repaired line)" : " (wrong line)"}</span>
            </span>
          </code>
        </pre>
        <p className="mt-4 min-h-[3.5rem] text-lg" role="status" data-testid="brake-outcome">
          It says: wait <span className="font-mono">{WAITS[which].toFixed(2)} s</span>. {over && <strong className={fixed ? "text-link" : ""}>{end}</strong>}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
          {fixed ? (
            <Link href={write} className={`${secondaryAction} text-lg`} data-testid="brake-write">Write it yourself →</Link>
          ) : (
            <button type="button" className={`${primaryAction} text-lg`} onClick={() => void change(true)} data-testid="brake-fix">Fix the line</button>
          )}
          {fixed && <button type="button" className={LINK} onClick={() => void change(false)}>Break it again</button>}
        </div>
      </div>
      <figure>
        <div ref={box} className="night relative h-[min(68svh,340px)] overflow-hidden rounded-lg bg-paper sm:h-[440px] lg:h-[min(66svh,600px)]">
          {flat ? <BrakeFlat run={run} other={null} time={time} gold={fixed} /> : near && <View3D id="latest-brake" look={look} clock={clock} tell={TELL} insets={INSETS} onFail={() => setFlat(true)} turn={turn} />}
          <p className="absolute right-3 top-3 rounded bg-paper/75 px-3 py-1 font-mono text-xl font-semibold" aria-hidden="true">{(run.at(time).vx * 3.6).toFixed(0)} km/h</p>
        </div>
        <figcaption className="mt-1 flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted">
          <span>Drawn live from the number the code returns. The damage is only drawn.</span>
          <button type="button" className={LINK} onClick={() => (playing ? clock.pause() : (setDone(false), clock.play(time >= run.length ? 0 : time)))} data-testid="brake-play">{playing ? "Pause" : time >= run.length ? "Play again" : "Play"}</button>
        </figcaption>
      </figure>
    </section>
  );
};
export default BrakeStory;
