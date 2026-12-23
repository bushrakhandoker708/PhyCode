import Link from "next/link";
import React, { useEffect, useState } from "react";
import FittedName from "@/components/Brand/FittedName";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import FlightView from "@/components/Flight/FlightView";
import { type Launch } from "@/components/Mission/LaunchScene";
import { guessedToday, mysteryOf } from "@/learn/daily";
import { dueCards, useLearn } from "@/learn/store";
import { flight, PLANETS } from "@/mission/escape";
import { useMission } from "@/mission/store";

const EARTH = PLANETS.earth;
const STAGES = ["Discover", "Understand the physics", "Discover the algorithm", "Implement", "Visualise", "Transfer"];

/**
 * The signed-in home: one thing to play with, one main action, where you left off, and one new thing to discover.
 * Every number on it comes from a real simulation or from this student's saved work.
 */
export default function Observatory({ name }: { name: string }) {
  const { data, ready } = useMission("escape-from-earth");
  const { data: learn } = useLearn();
  const [v, setV] = useState(8);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [tries, setTries] = useState<Launch[]>([]);
  // The result is told only when the flight on screen has ended.
  const [landed, setLanded] = useState<Launch | null>(null);
  const outcome = launch && landed === launch ? flight(EARTH, launch.v, launch.degrees).outcome : null;

  const started = ready && (data.launches.length > 0 || data.stage > 1);
  const finished = data.transfer.some(({ correct }) => correct);
  const best = data.attempts.filter(({ correct }) => correct).map(({ calls }) => calls);
  const mystery = mysteryOf();
  const [solvedMystery, setSolved] = useState(false);
  useEffect(() => setSolved(guessedToday(mystery.id)), [mystery.id]);
  const due = learn ? dueCards(learn).length : 0;

  const fire = () => {
    const now = { v, degrees: 90, id: Date.now() };
    setLaunch(now);
    setTries((t) => [...t.slice(-5), now]);
  };

  return (
    <section className="grid min-h-[calc(100vh-9rem)] items-center gap-10 py-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]" aria-labelledby="observatory" data-testid="observatory">
      <div className="[container-type:inline-size]">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-link">Your observatory</p>
        <h1 id="observatory" className="mt-4 text-[min(4.5rem,14cqi)] leading-[0.95]">
          What will you <span className="text-link">discover</span> today{name ? "," : "?"}
          {name && (
            <>
              {" "}
              <em className="mt-2 block text-link">
                <FittedName name={name} />
              </em>
            </>
          )}
        </h1>
        <div className="mt-10">
          <Link href="/mission/escape-from-earth" className={`${primaryAction} text-lg`} data-testid="observatory-main">
            {finished ? "Play Escape from Earth again" : started ? "Continue Escape from Earth" : "Launch experiment"} →
          </Link>
          {started && !finished && (
            <p className="mt-3 text-muted" data-testid="resume">
              Step {data.stage} of 6: {STAGES[data.stage - 1]}
            </p>
          )}
          {best.length > 0 && <p className="mt-3 text-muted">Your best search: {Math.min(...best)} simulations on four worlds.</p>}
        </div>
        <div className="mt-14 border-t border-line pt-6">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted">Today&apos;s mystery</p>
          <Link href={mystery.href} className="mt-2 inline-flex min-h-[44px] items-center font-heading text-3xl hover:text-link" data-testid="mystery">
            {mystery.question} {solvedMystery ? <span className="ml-3 text-base text-muted">played ✓</span> : <span className="ml-3 text-link">→</span>}
          </Link>
          {due > 0 && (
            <p className="mt-4">
              <Link href="/review" className="text-link underline underline-offset-4">
                {due} {due === 1 ? "card" : "cards"} to review
              </Link>
            </p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-[20px] bg-[#05070b] text-[#efe4bf] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)]">
        <div className="h-[48svh] min-h-[320px] lg:h-[min(62svh,620px)]">
          <FlightView planet={EARTH} launch={launch} earlier={tries.slice(0, -1)} label="Your launch from Earth" testId="observatory-scene" fill onLanded={() => setLanded(launch)} />
        </div>
        <div className="grid items-center gap-x-5 gap-y-2 border-t border-[#efe4bf]/10 px-4 pb-4 pt-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
          <label htmlFor="observatory-speed" className="flex items-baseline gap-3 sm:block">
            <span className="text-xs uppercase tracking-[0.2em] text-[#e2b943]">Launch speed</span>
            <output className="block whitespace-nowrap font-mono text-3xl">{v.toFixed(1)} km/s</output>
          </label>
          <input id="observatory-speed" type="range" min={2} max={16} step={0.1} value={v} onChange={(e) => setV(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((v - 2) / 14) * 100}%` }} aria-label="Launch speed in km/s" data-testid="observatory-speed" />
          <button type="button" className="min-h-[52px] min-w-[8rem] rounded-full bg-[#e2b943] px-7 text-xl font-semibold text-[#1d1a0e] shadow-[0_0_24px_rgba(226,185,67,0.35)] hover:bg-[#efc95a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efe4bf]" onClick={fire} data-testid="observatory-launch">
            Launch
          </button>
          <p className="min-h-[1.75rem] text-lg sm:col-span-3" role="status" data-testid="observatory-outcome">
            {outcome === "escapes" ? `${launch!.v.toFixed(1)} km/s escapes. Is there a slower one?` : outcome ? `${launch!.v.toFixed(1)} km/s falls back. Try faster.` : launch ? `Launched at ${launch.v.toFixed(1)} km/s…` : "Move the speed, then launch straight up."}
          </p>
        </div>
      </div>
    </section>
  );
}
