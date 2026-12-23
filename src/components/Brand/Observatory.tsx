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
  const outcome = launch ? flight(EARTH, launch.v, launch.degrees).outcome : null;

  const started = ready && (data.launches.length > 0 || data.stage > 1);
  const finished = data.transfer.some(({ correct }) => correct);
  const best = data.attempts.filter(({ correct }) => correct).map(({ calls }) => calls);
  const mystery = mysteryOf();
  const [solvedMystery, setSolved] = useState(false);
  useEffect(() => setSolved(guessedToday(mystery.id)), [mystery.id]);
  const due = learn ? dueCards(learn).length : 0;

  const fire = () => {
    const now = { v, degrees: 90 };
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

      <div>
        <FlightView planet={EARTH} launch={launch} earlier={tries.slice(0, -1)} label="Your launch from Earth" testId="observatory-scene" />
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <label className="min-w-[14rem] flex-1">
            <span className="flex items-baseline justify-between">
              <span className="text-muted">Launch speed</span>
              <output className="font-mono text-2xl">{v.toFixed(1)} km/s</output>
            </span>
            <input type="range" min={2} max={16} step={0.1} value={v} onChange={(e) => setV(Number(e.target.value))} className="mt-1 h-11 w-full" aria-label="Launch speed in km/s" data-testid="observatory-speed" />
          </label>
          <button type="button" className={secondaryAction} onClick={fire} data-testid="observatory-launch">
            Launch
          </button>
        </div>
        <p className="mt-3 min-h-[1.75rem] text-lg" role="status" data-testid="observatory-outcome">
          {outcome === "escapes" ? `${launch!.v.toFixed(1)} km/s escapes. Is there a slower one?` : outcome ? `${launch!.v.toFixed(1)} km/s falls back. Try faster.` : "Move the speed, then launch straight up."}
        </p>
      </div>
    </section>
  );
}
