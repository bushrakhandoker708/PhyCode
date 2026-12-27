import Link from "next/link";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import DualVisualiser from "@/components/Mission/DualVisualiser";
import FlightView from "@/components/Flight/FlightView";
import LaunchScene, { OUTCOME_WORDS, type Launch } from "@/components/Mission/LaunchScene";
import Mentor, { type MentorReply } from "@/components/Mission/Mentor";
import TwoStudents from "@/components/Mission/TwoStudents";
import { diagnose, loadModel } from "@/mission/diagnoseModel";
import { ACTIONS, type ActionId } from "@/mission/mentor";
import SearchLine, { round } from "@/components/Mission/SearchLine";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { usePhiContext } from "@/components/Phi/PhiProvider";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { CASES, energy, escapes, escapeSpeed, flight, FN, halvings, judge, PLANETS, SAMPLE, STARTER, threshold, TRANSFER, TRANSFER_FN, TRANSFER_STARTER, type CaseResult, type Finding, type PlanetId, type RunStatus, type Verdict } from "@/mission/escape";
import { runMission } from "@/mission/run";
import { useMission, type MissionData } from "@/mission/store";
import { MissionFeedbackForm, ReportProblem } from "@/components/Pilot/Feedback";
import { track } from "@/pilot/store";
import { useLearn } from "@/learn/store";
import { useProblems } from "@/problems/store";
import { nextChallenge, practiceFor } from "@/mission/practice";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-64 rounded bg-surface" /> });
const EXTENSIONS = [python()];
const MISSION = "escape-from-earth";
const STAGES = ["Discover", "Understand the physics", "Discover the algorithm", "Implement", "Visualise", "Transfer"] as const;
/** Short names for the stage bar. */
const SHORT = ["Launch", "Physics", "Search", "Code", "Replay", "New world"] as const;
const EARTH = PLANETS.earth;
const ANSWER = threshold(EARTH);

const addDone = (done: number[], n: number) => (done.includes(n) ? done : [...done, n]);

const Stage: React.FC<{ n: number; title: string; children: React.ReactNode }> = ({ n, title, children }) => (
  <section aria-labelledby={`stage-${n}`} className="space-y-6">
    <h2 id={`stage-${n}`} className="sr-only">
      Step {n}: {title}
    </h2>
    {children}
  </section>
);

/** The way on appears when the stage is done. Before that, one quiet line says what is left. */
const Next: React.FC<{ ready: boolean; onNext: () => void; why: string; label?: string }> = ({ ready, onNext, why, label = "Go on" }) => (
  <div className="flex flex-wrap items-center gap-4 pt-2">
    {ready ? (
      <button type="button" className={primaryAction} onClick={onNext} data-testid="next-stage">
        {label} →
      </button>
    ) : (
      <p className="text-muted" data-testid="next-why">{why}</p>
    )}
  </div>
);

const Choice: React.FC<{ name: string; options: [string, string][]; value?: string; onChange: (v: string) => void; legend: string }> = ({ name, options, value, onChange, legend }) => (
  <fieldset className="space-y-2">
    <legend className="mb-3 text-xl font-semibold">{legend}</legend>
    {options.map(([id, text]) => (
      <label key={id} className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded px-4 py-2 text-lg ${value === id ? "bg-action text-onAction" : "bg-paper/70"}`}>
        <input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} className="h-5 w-5" />
        {text}
      </label>
    ))}
  </fieldset>
);

/* 01: play first. Launch, see what happens, then try to find the slowest escape. */
function Discover({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [v, setV] = useState(8);
  const [degrees, setDegrees] = useState(90);
  const [launch, setLaunch] = useState<Launch | null>(null);
  // The result is kept and told only when the flight on screen ends, so it never spoils the launch.
  const [landed, setLanded] = useState<Launch | null>(null);
  const fire = () => {
    const now = { v, degrees, id: Date.now() };
    track("simulation_started", "escape");
    setLanded(null);
    setLaunch(now);
  };
  const land = () => {
    if (!launch || landed === launch) return;
    const item = launch;
    setLanded(item);
    change((d) => ({ launches: [...d.launches, { v: item.v, degrees: item.degrees, outcome: flight(EARTH, item.v, item.degrees).outcome }].slice(-40) }));
  };
  const escaped = data.launches.filter(({ outcome }) => outcome === "escapes").map((l) => l.v);
  const fell = data.launches.filter(({ outcome }) => outcome !== "escapes").map((l) => l.v);
  const low = fell.length ? Math.max(...fell) : null;
  const high = escaped.length ? Math.min(...escaped) : null;
  const angles = new Set(data.launches.filter(({ outcome }) => outcome === "escapes").map(({ degrees: d }) => d)).size;
  const ready = fell.length > 0 && escaped.length > 0 && data.launches.length >= 5;
  const last = launch && landed === launch ? flight(EARTH, launch.v, launch.degrees).outcome : null;
  return (
    <>
      {/* Space fills the width of the page; one mission-control bar sits under it, so no path crosses a control. */}
      <section className="-mx-5 overflow-hidden bg-[#05070b] text-[#efe4bf] sm:-mx-10 xl:-mx-14" aria-label="Launch pad">
        <div className="h-[58svh] min-h-[340px] sm:h-[min(70svh,760px)] sm:min-h-[420px]">
          <FlightView planet={EARTH} launch={launch} earlier={data.launches.slice(-8, launch && landed === launch ? -1 : undefined)} fill onLanded={land} />
        </div>
        <div className="grid items-center gap-x-6 gap-y-2 border-t border-[#efe4bf]/10 px-4 pb-4 pt-3 pr-20 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:pl-10 sm:pr-24 xl:pl-14" data-testid="mission-control">
          <label htmlFor="slide-speed" className="flex items-baseline gap-3 sm:block">
            <span className="text-xs uppercase tracking-[0.2em] text-[#e2b943]">Launch speed</span>
            <output className="block whitespace-nowrap font-mono text-3xl sm:text-4xl" data-testid="launch-speed">{v.toFixed(1)} km/s</output>
          </label>
          <input id="slide-speed" type="range" min={2} max={16} step={0.1} value={v} onChange={(e) => setV(Number(e.target.value))} className="mc-range w-full" style={{ ["--fill" as string]: `${((v - 2) / 14) * 100}%` }} aria-label="Launch speed in km/s" />
          <button type="button" className="min-h-[52px] min-w-[9rem] rounded-full bg-[#e2b943] px-8 text-xl font-semibold text-[#1d1a0e] shadow-[0_0_24px_rgba(226,185,67,0.35)] hover:bg-[#efc95a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#efe4bf]" onClick={fire} data-testid="launch">
            Launch
          </button>
          <p className="min-h-[1.75rem] text-lg sm:col-span-3" role="status" data-testid="launch-outcome">
            {last === "escapes" ? `${launch!.v.toFixed(1)} km/s escapes Earth.` : last ? `${launch!.v.toFixed(1)} km/s ${OUTCOME_WORDS[last as keyof typeof OUTCOME_WORDS]}.` : launch ? `Launched at ${launch.v.toFixed(1)} km/s…` : "Still on the ground. Move the speed and launch."}
          </p>
        </div>
      </section>
      <div className="space-y-5">
      {escaped.length > 0 && <h3 className="text-3xl text-link">Can you find the lowest speed that escapes Earth?</h3>}
      {low !== null && high !== null && low < high && (
        <p className="text-xl" data-testid="launch-gap">
          It is between <span className="font-mono">{low.toFixed(1)}</span> and <span className="font-mono">{high.toFixed(1)} km/s</span>.
          {data.launches.length >= 6 && " Guessing takes many launches. Try the middle of the gap each time: that is binary search."}
        </p>
      )}
      </div>
      {angles >= 2 && <p className="text-lg text-muted">Escaped at {angles} different directions: the direction does not decide it, the speed does.</p>}
      {data.launches.length > 0 && (
        <ol className="flex flex-wrap gap-2 text-base" data-testid="launch-log" aria-label="Your launches">
          {data.launches.slice(-16).map((item, i) => (
            <li key={i} className={`rounded px-2 py-0.5 font-mono ${item.outcome === "escapes" ? "bg-[#3E4A2A]" : "bg-paper/70"}`}>
              {item.v.toFixed(1)}
              <span className="sr-only">
                {" "}km/s at {item.degrees}°: {OUTCOME_WORDS[item.outcome as keyof typeof OUTCOME_WORDS]}
              </span>
            </li>
          ))}
        </ol>
      )}
      <details className="text-lg">
        <summary className="cursor-pointer text-link">More controls and what you are seeing</summary>
        <div className="mt-4 max-w-3xl space-y-4">
          <label className="block">
            <span className="text-muted">Direction above the ground: {degrees}°</span>
            <input id="slide-angle" type="range" min={10} max={90} step={5} value={degrees} onChange={(e) => setDegrees(Number(e.target.value))} className="mt-1 h-11 w-full" aria-label="Launch direction in degrees" />
          </label>
          <p>A real simulation of one push and then only gravity: no air, no engine after launch, nothing else in space. From the ground no speed gives an orbit, so every path that does not escape comes back down.</p>
          {!data.prediction && <Prediction onDone={(prediction) => change({ prediction })} />}
        </div>
      </details>
      <Next ready={ready} onNext={() => change((d) => ({ stage: 2, done: addDone(d.done, 1) }))} why="Find one speed that falls back and one that escapes (five launches)." />
    </>
  );
}

function Prediction({ onDone }: { onDone: (p: { choice: string; why: string }) => void }) {
  const [choice, setChoice] = useState<string>();
  const [why, setWhy] = useState("");
  return (
    <div className={`${PANEL} max-w-3xl space-y-5`} data-testid="prediction">
      <Choice
        name="predict"
        legend="Before you launch: what decides whether a rocket escapes Earth?"
        value={choice}
        onChange={setChoice}
        options={[
          ["speed", "Only its speed"],
          ["direction", "Its speed and the direction it points"],
          ["mass", "Its speed and its mass: heavier rockets need more"],
          ["all", "Speed, direction and mass"],
        ]}
      />
      <label className="block">
        <span className="text-lg">Why do you think so? One sentence is enough, or leave it empty.</span>
        <input value={why} onChange={(e) => setWhy(e.target.value)} maxLength={200} className="mt-2 w-full rounded bg-paper p-3 text-lg" />
      </label>
      <button type="button" className={primaryAction} disabled={!choice} onClick={() => {
          track("prediction_submitted", "escape");
          onDone({ choice: choice!, why: why.trim() });
        }}>
        Keep my prediction and start
      </button>
    </div>
  );
}

/* 02: two rockets, one five times heavier. Guess, launch both, then see why the mass cancels. */
const ROCKETS = [
  { name: "A", mass: 1000 },
  { name: "B", mass: 5000 },
] as const;
const kg = (n: number) => `${n.toLocaleString("en-GB")} kg`;
const signed = (n: number, digits = 1) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toFixed(digits)}`;

/** Two real launches, just below and just above Earth's escape speed, with the energy of each. Shown beside the student's code. */
function EnergyCompare({ id }: { id: number }) {
  const edge = escapeSpeed(EARTH);
  // Below: far enough under the edge that the whole way back fits in the picture. Above: just over it.
  const pair = [Math.floor(edge * 10) / 10 - 0.8, Math.ceil(edge * 10) / 10 + 0.2].map((v) => Number(v.toFixed(1)));
  return (
    <div className={`${PANEL} space-y-4`} id="energy-compare" data-testid="energy-compare">
      <h3 className="text-2xl">Two launches, either side of {edge.toFixed(2)} km/s</h3>
      <div className="overflow-hidden rounded-lg bg-[#05070b]">
        <FlightView planet={EARTH} launch={{ v: pair[1], degrees: 45, id }} earlier={[{ v: pair[0], degrees: 45 }]} label={`Launches at ${pair[0]} and ${pair[1]} km/s.`} testId="compare-scene" />
      </div>
      <ul className="space-y-1 text-lg">
        {pair.map((v) => (
          <li key={v}>
            <span className="font-mono">{v} km/s</span>: {OUTCOME_WORDS[flight(EARTH, v, 45).outcome]}. Total energy {signed(energy(EARTH, v))} MJ/kg.
          </li>
        ))}
      </ul>
      <p className="text-lg">Below zero, gravity always brings the rocket back. At zero or above it never does. Which of these two speeds does your code return, and which should it?</p>
    </div>
  );
}

/** Kinetic, potential and net energy per kilogram on one axis with zero in the middle. */
const EnergyAxis: React.FC<{ v: number }> = ({ v }) => {
  const kinetic = (v * v) / 2;
  const potential = -EARTH.mu / EARTH.radius;
  const net = kinetic + potential;
  const span = Math.max(80, Math.ceil(Math.max(kinetic, -potential) / 20) * 20);
  const x = (e: number) => 50 + (e / span) * 50;
  const bar = (from: number, to: number) => ({ left: `${Math.min(x(from), x(to))}%`, width: `${Math.abs(x(to) - x(from))}%` });
  return (
    <figure className="space-y-2" data-testid="energy-axis">
      <div className="relative h-24 rounded-lg bg-paper/70">
        <div className="absolute inset-y-2 w-px bg-ink/60" style={{ left: "50%" }} aria-hidden="true" />
        <div className="absolute top-3 h-6 rounded-sm bg-link" style={bar(0, kinetic)} aria-hidden="true" />
        <div className="absolute top-10 h-6 rounded-sm bg-[#F4A684]" style={bar(potential, 0)} aria-hidden="true" />
        <div className="absolute top-1 h-[5.5rem] w-1 -translate-x-1/2 rounded bg-[#efe4bf] shadow-[0_0_8px_rgba(239,228,191,0.8)]" style={{ left: `${x(net)}%` }} aria-hidden="true" />
        <span className="absolute bottom-0.5 left-1 font-mono text-xs text-muted">−{span}</span>
        <span className="absolute bottom-0.5 -translate-x-1/2 font-mono text-xs text-muted" style={{ left: "50%" }}>0</span>
        <span className="absolute bottom-0.5 right-1 font-mono text-xs text-muted">+{span} MJ/kg</span>
      </div>
      <figcaption className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-base">
        <span className="whitespace-nowrap"><span className="text-link">■</span> kinetic {signed(kinetic)} MJ/kg</span>
        <span className="whitespace-nowrap"><span className="text-[#F4A684]">■</span> potential {signed(potential)} MJ/kg</span>
        <span className="whitespace-nowrap font-semibold">▮ net {signed(net)} MJ/kg</span>
      </figcaption>
    </figure>
  );
};

function Understand({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [guess, setGuess] = useState<string>();
  const [v, setV] = useState(12);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [landed, setLanded] = useState(false);
  const [trials, setTrials] = useState<number[]>([]);
  const [why, setWhy] = useState(false);
  const [free, setFree] = useState(false);
  const [mine, setMine] = useState([
    { mass: 1000, v: 12 },
    { mass: 5000, v: 12 },
  ]);
  const [unused, setUnused] = useState<string>();
  const draft = free ? mine : ROCKETS.map((r) => ({ mass: r.mass, v }));
  // Results come only from what was launched. Moving a slider afterwards changes the next launch, not this one.
  const [flown, setFlown] = useState<{ rockets: { mass: number; v: number }[]; free: boolean; guess?: string } | null>(null);
  const shown = launch && flown ? flown.rockets : draft;
  const speeds = shown.map((r) => r.v);
  const outcomes = speeds.map((s) => flight(EARTH, s, 45).outcome);
  const fire = () => {
    setLanded(false);
    setFlown({ rockets: draft.map((r) => ({ ...r })), free, guess });
    setLaunch({ v: draft[0].v, degrees: 45, id: Date.now() });
  };
  const land = () => {
    setLanded(true);
    if (flown && !flown.free) setTrials((t) => (t.includes(flown.rockets[0].v) ? t : [...t, flown.rockets[0].v]));
  };
  const edited = Boolean(flown) && JSON.stringify(flown!.rockets) !== JSON.stringify(draft);
  const word = (o: string) => (o === "escapes" ? "escapes" : "falls back");
  const right = (() => {
    const e = escapes(EARTH, speeds[0]);
    return flown?.guess === (e ? "both" : "neither");
  })();
  const sameSpeed = speeds[0] === speeds[1];
  return (
    <>
      <section className="-mx-5 overflow-hidden bg-[#05070b] text-[#efe4bf] sm:-mx-10 xl:-mx-14" aria-label="Two rockets">
        <div className="relative h-[52svh] min-h-[320px] sm:h-[min(62svh,680px)]">
          <FlightView planet={EARTH} launch={launch} earlier={launch && !sameSpeed ? [{ v: speeds[1], degrees: 45 }] : []} fill onLanded={land} label={launch ? `Rocket A, ${kg(shown[0].mass)}, and rocket B, ${kg(shown[1].mass)}, launched at ${speeds[0]} and ${speeds[1]} km/s.` : undefined} />
          <div className="pointer-events-none absolute left-3 top-28 max-w-[60%] space-y-1 text-base max-sm:hidden" data-testid="twin-labels">
            {shown.map((r, i) => (
              <p key={i} className="whitespace-nowrap rounded bg-black/55 px-2 py-1 font-mono">
                {ROCKETS[i].name} · {kg(r.mass)} · {r.v.toFixed(1)} km/s
              </p>
            ))}
            {launch && sameSpeed && <p className="rounded bg-black/55 px-2 py-1 text-[#e2b943]">Same speed, same path: B flies exactly on top of A.</p>}
            {launch && !sameSpeed && <p className="rounded bg-black/55 px-2 py-1 text-[#e2b943]">The faint line is B&apos;s path.</p>}
          </div>
        </div>
        <div className="space-y-3 border-t border-[#efe4bf]/10 px-4 py-4 max-sm:pr-20 sm:px-10 xl:px-14" data-testid="twin-control">
          <p className="font-mono text-sm sm:hidden">
            {shown.map((r, i) => `${ROCKETS[i].name} ${kg(r.mass)} · ${r.v.toFixed(1)} km/s`).join("  |  ")}
            {launch && sameSpeed && <span className="block font-sans text-[#e2b943]">Same speed, same path: B flies on top of A.</span>}
          </p>
          {!free ? (
            <>
              <fieldset>
                <legend className="text-xl sm:text-2xl">One rocket is five times heavier. Both launch at {v} km/s. Which escapes?</legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[["a", "A (1,000 kg)"], ["b", "B (5,000 kg)"], ["both", "Both"], ["neither", "Neither"]].map(([id, text]) => (
                    <label key={id} className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-4 ${guess === id ? "border-[#e2b943] bg-[#e2b943]/20" : "border-[#efe4bf]/30"}`}>
                      <input type="radio" name="twin-guess" value={id} checked={guess === id} onChange={() => { setGuess(id); setLaunch(null); setLanded(false); }} className="sr-only" />
                      {text}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm uppercase tracking-[0.2em] text-[#e2b943]">Speed for both</span>
                {[9, 12].map((s) => (
                  <button key={s} type="button" aria-pressed={v === s} onClick={() => { setV(s); setLaunch(null); setLanded(false); }} className={`min-h-[44px] rounded-full border px-4 font-mono ${v === s ? "border-[#e2b943] bg-[#e2b943]/20" : "border-[#efe4bf]/30"}`}>
                    {s} km/s
                  </button>
                ))}
                <button type="button" disabled={!guess} onClick={fire} className="min-h-[52px] rounded-full bg-[#e2b943] px-8 text-lg font-semibold text-[#1d1a0e] disabled:opacity-40" data-testid="twin-launch">
                  Launch both
                </button>
                {!guess && <span className="text-sm text-[#c8c19e]">Guess first.</span>}
              </div>
            </>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {mine.map((r, i) => (
                <fieldset key={i} className="space-y-1">
                  <legend className="font-semibold">Rocket {ROCKETS[i].name}</legend>
                  <label className="block text-sm">
                    mass <span className="font-mono">{kg(r.mass)}</span>
                    <input type="range" min={100} max={20000} step={100} value={r.mass} onChange={(e) => setMine((m) => m.map((x, j) => (j === i ? { ...x, mass: Number(e.target.value) } : x)))} className="mc-range w-full" style={{ ["--fill" as string]: `${(r.mass / 20000) * 100}%` }} aria-label={`Mass of rocket ${ROCKETS[i].name} in kg`} />
                  </label>
                  <label className="block text-sm">
                    speed <span className="font-mono">{r.v.toFixed(1)} km/s</span>
                    <input type="range" min={4} max={16} step={0.1} value={r.v} onChange={(e) => setMine((m) => m.map((x, j) => (j === i ? { ...x, v: Number(e.target.value) } : x)))} className="mc-range w-full" style={{ ["--fill" as string]: `${((r.v - 4) / 12) * 100}%` }} aria-label={`Speed of rocket ${ROCKETS[i].name} in km/s`} />
                  </label>
                </fieldset>
              ))}
              <button type="button" onClick={fire} className="min-h-[52px] rounded-full bg-[#e2b943] px-8 text-lg font-semibold text-[#1d1a0e] sm:col-span-2 sm:justify-self-start">
                Launch both
              </button>
            </div>
          )}
          <p className="min-h-[1.75rem] text-lg" role="status" data-testid="twin-result">
            {!launch ? "" : !landed ? "Both launched…" : `A ${word(outcomes[0])}, B ${word(outcomes[1])}.${!flown?.free ? (right ? " Your guess was right." : " Not what you guessed. Look at the energy below.") : ""}${edited ? " You have changed the settings since: launch again to try them." : ""}`}
          </p>
        </div>
      </section>

      {landed && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2">
          <div className={`${PANEL} space-y-4`}>
            <h3 className="text-2xl">Energy for each kilogram, at {speeds[0].toFixed(1)} km/s</h3>
            <EnergyAxis v={speeds[0]} />
            <p className="text-lg">The net is {energy(EARTH, speeds[0]) >= 0 ? "zero or more, so nothing pulls the rocket all the way back" : "below zero, so gravity wins and the rocket comes back"}.</p>
            <h4 className="pt-2 text-xl">The whole rocket</h4>
            <ul className="space-y-1 font-mono text-base" data-testid="total-energy">
              {shown.map((r, i) => (
                <li key={i} className="whitespace-nowrap">
                  {ROCKETS[i].name}: {signed((energy(EARTH, r.v) * r.mass) / 1000, 0)} GJ ({kg(r.mass)} × {signed(energy(EARTH, r.v))} MJ/kg)
                </li>
              ))}
            </ul>
            <p className="text-lg">{!flown?.free || speeds[0] === speeds[1] ? "The heavier rocket has more energy in total, and needs more in total, by the same factor. Per kilogram they are equal, and that decides the path." : "Different speeds give different energy per kilogram, so the paths differ. The masses still do not matter."}</p>
          </div>
          <div className={`${PANEL} space-y-4`}>
            <h3 className="text-2xl">Why the mass does not matter</h3>
            {!why ? (
              <button type="button" className={secondaryAction} onClick={() => setWhy(true)} data-testid="show-why">
                Show the maths
              </button>
            ) : (
              <ol className="space-y-4 text-lg" data-testid="mass-cancels">
                <li>
                  <p className="text-muted">Escape needs the total energy to be at least zero:</p>
                  <Maths left="1/2*m*v**2 - G*M*m/R" right="0" block className="text-2xl" />
                </li>
                <li>
                  <p className="text-muted">Every term has the mass m in it. Take it out:</p>
                  <Maths left="m*(1/2*v**2 - G*M/R)" right="0" block className="text-2xl" />
                </li>
                <li>
                  <p className="text-muted">A rocket has some mass, so m is not zero. Divide by it, and it is gone:</p>
                  <Maths left="1/2*v**2" right="G*M/R" block className="text-2xl" />
                </li>
                <li>
                  <p className="text-muted">So the escape speed is the same for every mass:</p>
                  <Maths left="v" right="sqrt(2*G*M/R)" block className="text-2xl" />
                  <p className="font-mono">= {escapeSpeed(EARTH).toFixed(2)} km/s for Earth</p>
                </li>
                <li className="text-base text-muted">In words: a heavier rocket needs more energy to climb out, but it has the same amount more kinetic energy at the same speed. The mass divides out.</li>
              </ol>
            )}
            <details className="text-base">
              <summary className="cursor-pointer text-link">More: what these terms mean</summary>
              <div className="mt-2 space-y-2">
                <p>½mv² is the kinetic energy, the energy of moving. −GMm/r is the potential energy in Earth&apos;s gravity: negative, because energy is needed to climb out to where it is zero. G is the gravitational constant, M is Earth&apos;s mass and R is its radius.</p>
                <p>This model has one push and then only gravity: no air and no engine after launch. With air, a heavier rocket of the same shape does lose less speed, which is a different question.</p>
              </div>
            </details>
          </div>
        </div>
      )}

      {trials.length > 0 && (
        <div className={`${PANEL} max-w-3xl space-y-4`}>
          <Choice
            name="mass"
            legend="New question: a rocket twice as heavy is launched from Earth. What escape speed does it need?"
            value={data.massAnswer}
            onChange={(massAnswer) => change({ massAnswer })}
            options={[
              ["double", "About 22.4 km/s, twice as fast"],
              ["same", "The same, about 11.2 km/s"],
              ["half", "About 5.6 km/s, half as fast"],
            ]}
          />
          {data.massAnswer && (
            <p className="text-lg" data-testid="mass-feedback">
              {data.massAnswer === "same" ? "Right. The mass is in both energies, so it cancels." : "Not quite. Launch A and B again at the same speed and watch the paths: they are one line."}
            </p>
          )}
          {!free && (
            <button type="button" className={`${TEXT_LINK} text-lg`} onClick={() => { setFree(true); setLaunch(null); setLanded(false); }}>
              Now change each rocket&apos;s mass and speed yourself
            </button>
          )}
        </div>
      )}

      {data.massAnswer === "same" && (
        <div className={`${PANEL} max-w-3xl space-y-4`} data-testid="unused-parameter">
          <p className="text-xl">A student wrote this check. One of its inputs is never needed. Which one?</p>
          <pre className="overflow-x-auto rounded bg-paper p-4 font-mono text-base leading-7">{`def escapes(speed, rocket_mass):
    energy = speed ** 2 / 2 - MU / R
    return energy >= 0`}</pre>
          <div className="flex flex-wrap gap-2">
            {[["speed", "speed"], ["rocket_mass", "rocket_mass"]].map(([id, text]) => (
              <button key={id} type="button" aria-pressed={unused === id} onClick={() => setUnused(id)} className={`min-h-[44px] rounded-full border px-4 font-mono ${unused === id ? "border-action bg-action/20" : "border-line"}`}>
                {text}
              </button>
            ))}
          </div>
          {unused && <p className="text-lg">{unused === "rocket_mass" ? "Yes. The energy per kilogram needs only the speed, so rocket_mass can go." : "Speed is used in the energy line. Look for the input that no line reads."}</p>}
          {unused === "rocket_mass" && <p className="text-2xl text-link">If you did not know the formula, could you find the slowest escape using only launches that say yes or no?</p>}
        </div>
      )}
      <Next ready={data.massAnswer === "same" && trials.length > 0} onNext={() => change((d) => ({ stage: 3, done: addDone(d.done, 2) }))} why="Guess, launch both rockets, then answer the new question." label="Find it with yes or no" />
    </>
  );
}

const Bar: React.FC<{ name: string; value: number; max: number; colour: string }> = ({ name, value, max, colour }) => (
  <div>
    <div className="flex justify-between">
      <span>{name}</span>
      <span className="font-semibold">{value.toFixed(1)} MJ</span>
    </div>
    <div className="mt-1 h-5 rounded bg-paper">
      <div className={`h-5 rounded ${colour}`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  </div>
);

/* 03: one test at a time, until halving appears. */
function DiscoverAlgorithm({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [typed, setTyped] = useState("");
  const probes = data.probes;
  const fails = probes.filter(({ ok }) => !ok).map(({ v }) => v);
  const wins = probes.filter(({ ok }) => ok).map(({ v }) => v);
  const low = Math.max(1, ...fails);
  const high = Math.min(20, ...wins);
  const gap = high - low;
  const best = halvings(1, 20, 0.1);
  const test = (v: number) => {
    if (!(v >= 1 && v <= 20)) return;
    change((d) => ({ probes: [...d.probes, { v, ok: escapes(EARTH, v) }].slice(-60) }));
    setTyped("");
  };
  return (
    <>
      <div className="max-w-4xl space-y-4 text-xl leading-[1.75]">
        <p>The simulation now gives you one tool: escapes(v). It launches one rocket at v km/s and answers True or False. You know that 1 km/s fails and 20 km/s escapes. Find the slowest speed that escapes, to within 0.1 km/s, with as few launches as you can.</p>
      </div>
      <SearchLine from={1} to={20} probes={probes} />
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          test(Number(typed));
        }}
      >
        <label className="block">
          <span className="text-lg">Speed to test, from 1 to 20 km/s</span>
          <input id="probe" value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="decimal" className="mt-2 block min-h-[46px] w-48 rounded bg-paper px-3 font-mono text-xl" />
        </label>
        <button type="submit" className={primaryAction} disabled={!(Number(typed) >= 1 && Number(typed) <= 20)}>
          escapes({typed || "v"})
        </button>
        <button type="button" className={secondaryAction} onClick={() => test(Number(((low + high) / 2).toFixed(4)))} disabled={probes.length < 2}>
          Test the middle of the gap
        </button>
        <button type="button" className={secondaryAction} onClick={() => change({ probes: [] })} disabled={!probes.length}>
          Start again
        </button>
      </form>
      <p className="text-xl" data-testid="probe-status">
        {probes.length} launches so far. The answer is between {round(low)} and {round(high)} km/s{gap <= 0.1 ? `: found, within ${round(gap)} km/s.` : "."}
      </p>
      {probes.length >= 2 && (
        <div className="flex items-start gap-4 rounded-lg bg-elevated/90 p-6" data-testid="phi-question">
          <PhiAvatar className="h-14 w-14 shrink-0" />
          <div className="space-y-4">
            <p className="text-xl font-semibold">If 12 km/s escapes and 10 km/s fails, do we really need to test every speed in between?</p>
            <div className="flex flex-wrap gap-3">
              {[
                ["all", "Yes, any of them could be the answer"],
                ["middle", "No, one test in the middle rules out half"],
                ["unsure", "I am not sure"],
              ].map(([id, text]) => (
                <button key={id} type="button" className={data.phiAnswer === id ? primaryAction : secondaryAction} onClick={() => change({ phiAnswer: id })}>
                  {text}
                </button>
              ))}
            </div>
            {data.phiAnswer && (
              <p className="text-lg" data-testid="phi-answer">
                {data.phiAnswer === "middle"
                  ? "Yes. Escaping never stops once the speed is high enough: if 11 escapes, so does everything faster. So one test at 11 settles a whole half of the gap."
                  : "Try it: test 11. If it escapes, every speed above 11 escapes too, so you never need to test them. If it fails, every speed below fails. Either way half the gap is gone after one launch."}
              </p>
            )}
          </div>
        </div>
      )}
      {gap <= 0.1 && (
        <p className="text-xl">
          You needed {probes.length} launches. Halving from 1 to 20 needs {best}. Testing every 0.1 km/s from 1 up would need {Math.round((ANSWER - 1) / 0.1) + 1}. That is binary search on a range of speeds.
        </p>
      )}
      <Next ready={gap <= 0.1 && Boolean(data.phiAnswer)} onNext={() => change((d) => ({ stage: 4, done: addDone(d.done, 3) }))} why="Narrow the gap to 0.1 km/s and answer Phi's question." />
    </>
  );
}

/** What to say when a run stopped for a reason other than the student's code. */
const STOPPED: Record<RunStatus, string> = {
  unavailable: "Python could not start in this browser. Reload the page and run it again.",
  internal: "Something went wrong inside PhyCode, not in your code. Run it again.",
  cancelled: "This run was stopped because a newer one started.",
  timeout: "Your code ran past the time limit. Does every loop end? Each pass must make the gap smaller.",
};

/* 04 and 06 share the editor and the runner. */
function useRunner(fn: string, cases: typeof CASES) {
  const [running, setRunning] = useState(false);
  const [run, setRun] = useState<{ verdict: Verdict; traced?: CaseResult; source: string } | null>(null);
  const go = useCallback(
    async (source: string) => {
      setRunning(true);
      const result = await runMission(source, fn, cases);
      const verdict = judge(result, cases);
      setRun({ verdict, traced: "results" in result ? result.results[0] : undefined, source });
      setRunning(false);
      return { verdict, result };
    },
    [fn, cases],
  );
  return { running, run, go, setRun };
}

const Results: React.FC<{ verdict: Verdict; hide?: boolean }> = ({ verdict, hide }) => (
  <div className="overflow-x-auto">
    <table className="w-full min-w-[36rem] text-left text-lg" data-testid="results">
      <thead className="text-muted">
        <tr>
          <th className="py-2 pr-4 font-normal">Planet</th>
          <th className="py-2 pr-4 font-normal">low, high, epsilon</th>
          <th className="py-2 pr-4 font-normal">You returned</th>
          {!hide && <th className="py-2 pr-4 font-normal">Slowest escape</th>}
          <th className="py-2 pr-4 font-normal">Simulations</th>
          <th className="py-2 font-normal">Result</th>
        </tr>
      </thead>
      <tbody>
        {verdict.rows.map((row, i) => (
          <tr key={i} className="border-t border-line/40">
            <td className="py-2 pr-4">{row.planet}</td>
            <td className="py-2 pr-4 font-mono">{row.args.join(", ")}</td>
            <td className="py-2 pr-4 font-mono">{row.error ? "error" : row.result !== undefined ? round(row.result) : "–"}</td>
            {!hide && <td className="py-2 pr-4 font-mono">{round(row.answer)}</td>}
            <td className={`py-2 pr-4 ${row.calls > row.budget ? "font-semibold text-[#F4A684]" : ""}`}>
              {row.calls.toLocaleString("en-GB")} <span className="text-muted">(halving: {row.budget - 2})</span>
            </td>
            <td className="py-2">{!row.ok ? "wrong" : row.calls > row.budget ? "right, over the launch budget" : row.calls <= row.budget - 2 ? "right, as few launches as halving" : "right, within the launch budget"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

function Implement({ data, change, onReplay, examples }: { examples?: { label: string; text: string }[]; data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void; onReplay: (traced: CaseResult, source: string, findings: Finding[], correct: boolean) => void }) {
  const [source, setSource] = useState(data.code ?? STARTER);
  // The draft is kept as the student types, so a closed tab or a sign-in loses nothing.
  useEffect(() => {
    if (source === (data.code ?? STARTER)) return;
    const timer = setTimeout(() => change({ code: source }), 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);
  const { running, run, go } = useRunner(FN, CASES);
  const [hint, setHint] = useState(false);
  const [smaller, setSmaller] = useState<{ v: number; ok: boolean }[] | null>(null);
  const finding: Finding | undefined = run?.verdict.findings[0];
  const passed = run?.verdict.passed;
  /** The result on screen belongs to code that has since been edited. */
  const stale = Boolean(run) && run!.source !== source;
  const judged = run && !stale && !run.verdict.stopped ? run : null;
  // "Why did this happen?" is answered from this run, and only while it still belongs to the code on screen.
  usePhiContext(useMemo(() => ({
    at: "escape-from-earth",
    code: { text: source, fn: FN },
    run: judged ? { title: "Escape from Earth", passed: judged.verdict.passed, finding: judged.verdict.findings[0], can: judged.traced?.calls ? "replay" : undefined } : undefined,
  }) as never, [source, judged]));
  const again = useRef(() => {});
  again.current = () => run?.traced && onReplay(run.traced, run.source, run.verdict.findings, run.verdict.correct);
  useEffect(() => {
    const play = () => again.current();
    window.addEventListener("phi:replay", play);
    return () => window.removeEventListener("phi:replay", play);
  }, []);
  const learn = useLearn();
  /** Each real mistake becomes a practice card in a new setting, reviewed on the student's own schedule. */
  const savePractice = (id: string, all = true, title = finding?.title ?? id) => {
    const cards = practiceFor(id).slice(0, all ? undefined : 1);
    learn.addCards(cards.map((card, i) => ({ id: `mission-escape:${id}:${i}`, source: "mistake" as const, href: "/mission/escape-from-earth", from: `Escape from Earth: ${title}`, front: card.front, back: card.back })));
  };
  const { change: changeProblems } = useProblems();
  const submit = async () => {
    change({ code: source });
    const { verdict, result } = await go(source);
    setHint(false);
    setSmaller(null);
    // A run the student's code did not stop (Python failed to start, a time limit, a newer run) is not an attempt.
    if (verdict.stopped) return;
    const calls = "results" in result ? result.results.reduce((sum, r) => sum + (r.calls?.length ?? 0), 0) : 0;
    const n = data.attempts.length + 1;
    track("code_executed", `escape-${n}`);
    if (!verdict.correct) track("incorrect_attempt", `escape-${n}`, { kind: verdict.findings[0]?.id ?? "" });
    if (verdict.findings[0] && verdict.findings[0].id !== "slow-search") {
      track("diagnosis_offered", `escape-${n}`, { kind: verdict.findings[0].id });
      savePractice(verdict.findings[0].id, false, verdict.findings[0].title);
    }
    else if (data.attempts.some((a) => !a.correct)) track("code_repaired", "escape");
    change((d) => ({ attempts: [...d.attempts, { at: new Date().toISOString(), correct: verdict.correct, efficient: verdict.efficient, calls, findings: verdict.findings.map(({ id }) => id), help: d.help }].slice(-30) }));
    // The Mistake Laboratory remembers the first wrong search and its repair, with the checker's own finding as the cause.
    const now = Date.now();
    const finding = verdict.findings.find((f) => f.id !== "slow-search");
    if (!verdict.correct && !data.attempts.some((a) => a.correct))
      changeProblems((d) =>
        d.mistakes?.["escape-from-earth"]
          ? d
          : { ...d, mistakes: { ...d.mistakes, "escape-from-earth": { id: "escape-from-earth", at: now, what: "The search did not return a right escape speed for every planet.", cause: finding ? `The checker found: ${finding.title.replace(/\.$/, "")}.` : null, reviews: [] } } },
      );
    if (verdict.correct)
      changeProblems((d) => {
        const m = d.mistakes?.["escape-from-earth"];
        return m && !m.repairedAt ? { ...d, mistakes: { ...d.mistakes, "escape-from-earth": { ...m, repairedAt: now, tries: n, helped: data.help > 0 } } } : d;
      });
  };
  /** When set, two launches either side of the escape speed play here, without leaving the code. */
  const [compare, setCompare] = useState(0);
  const explain = async (text: string): Promise<MentorReply | null> => {
    // Phi reads the exact code that was run, not what is in the editor now.
    const reply = await askMentor(text, finding!, run?.source ?? source);
    change((d) => ({ explanations: [...d.explanations, { at: new Date().toISOString(), text, action: reply?.action, mode: reply?.mode, chosenBy: reply?.chosenBy, unsure: reply?.diagnosis?.unsure }].slice(-20) }));
    return reply;
  };
  return (
    <>
      <div className="max-w-4xl space-y-4 text-xl leading-[1.75]">
        <p>
          Write <code className="font-mono">{FN}(low, high, epsilon)</code>. You may assume low fails and high escapes. Return a speed that escapes and is at most epsilon above the slowest one that does. Use as few calls of <code className="font-mono">escapes(v)</code> as you can: each one is a whole launch.
        </p>
        <p className="text-lg text-muted">Your code runs in this browser only. It is tested on Earth, Mars, the Moon and Jupiter.</p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 2xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg">
            <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="300px" style={{ fontSize: 17 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primaryAction} onClick={submit} disabled={running} data-testid="run-code">
              {running ? "Running the launches…" : "Run the tests"}
            </button>
            <button type="button" className={secondaryAction} onClick={() => setSource(STARTER)}>
              Start from the beginning
            </button>
            {data.attempts.length >= 2 && !passed && (
              <button
                type="button"
                className={secondaryAction}
                onClick={() => {
                  setSource(SAMPLE);
                  change((d) => ({ sawSolution: true, help: Math.max(d.help, 3) }));
                }}
              >
                Show a worked solution
              </button>
            )}
          </div>
          {data.sawSolution && <p className="text-muted">You have seen the worked solution. Step 6 is where you show what you can do alone.</p>}
        </div>
        <div className="space-y-6">
          {run && (
            <div className={`${PANEL} space-y-4`}>
              <p className="text-2xl font-semibold" data-testid="verdict">
                {run.verdict.stopped ? STOPPED[run.verdict.stopped] : passed ? "All four planets are right, within the launch budget." : run.verdict.correct ? "Right answers, but too many launches." : "Not yet right."}
              </p>
              {run.verdict.stopped && <p className="text-lg text-muted">This run is not counted, and your code has not been judged.</p>}
              {stale && (
                <p className="border-l-2 border-action pl-3 text-lg" role="status" data-testid="stale-verdict">
                  Your code has changed. Run it again to verify this version.
                </p>
              )}
              {!run.verdict.stopped && <Results verdict={run.verdict} />}
              {run.traced?.calls && (
                <button type="button" className={secondaryAction} onClick={() => onReplay(run.traced!, run.source, run.verdict.findings, run.verdict.correct)}>
                  Replay the Earth test in space and as a search
                </button>
              )}
            </div>
          )}
          {finding && (
            <Mentor
              finding={finding}
              hintShown={hint}
              onHint={() => {
                track("hint_requested", `escape-${data.attempts.length}`);
                setHint(true);
                change((d) => ({ help: Math.max(d.help, 2) }));
              }}
              onReplay={() => run?.traced && onReplay(run.traced, run.source, run.verdict.findings, run.verdict.correct)}
              examples={examples}
              onExperiment={() => {
                setCompare(Date.now());
                setTimeout(() => document.getElementById("energy-compare")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
              }}
              onSmaller={async () => {
                const small = await runMission(source, FN, [{ planet: "earth", args: [10, 12, 0.5] }]);
                setSmaller("results" in small && small.results[0].calls ? small.results[0].calls : []);
              }}
              onExplain={explain}
              onReason={(step, text, was) => {
                if (was !== "clarify") track("diagnosis_rejected", `escape-${finding.id}`);
                change((d) => ({ explanations: [...d.explanations, { at: new Date().toISOString(), text, action: step, mode: "written", chosenBy: "student" }].slice(-20) }));
              }}
              onSense={(choice) => {
                if (choice === "other") track("diagnosis_rejected", `escape-${finding.id}`);
                if (choice === "practice") savePractice(finding.id);
              }}
            />
          )}
          {compare > 0 && <EnergyCompare id={compare} />}
          {smaller && (
            <div className={PANEL} data-testid="smaller">
              <h3 className="text-xl font-semibold">Your code on a small case: Earth, low 10, high 12, epsilon 0.5</h3>
              <SearchLine from={10} to={12} probes={smaller} answer={ANSWER} />
              <p className="text-lg">{smaller.length ? `Tests in order: ${smaller.map(({ v, ok }) => `${round(v)} ${ok ? "escapes" : "fails"}`).join(", ")}.` : "Your code ran no test on this case."} Follow them with your finger: after each test, where must the answer be?</p>
            </div>
          )}
        </div>
      </div>
      <Next ready={Boolean(run?.verdict.correct) && !stale} onNext={() => (run?.traced ? onReplay(run.traced, run.source, run.verdict.findings, run.verdict.correct) : change((d) => ({ stage: 5, done: addDone(d.done, 4) })))} why="Make every planet right. A slow but correct search may go on; the replay shows why it is slow." />
    </>
  );
}

/** Sends the student's own words to the mentor. The run's facts go with them; the server picks one allowed action. */
/**
 * Phi Diagnose reads the student's words in this browser and picks a teaching step among those the run allows.
 * The server then only writes the words for that step (Gemma on the owner's computer, or Phi's written text).
 * If the model cannot load, Phi says so and gives written guidance chosen by word matching: never a pretend diagnosis.
 */
async function askMentor(text: string, finding: Finding, source: string): Promise<MentorReply | null> {
  const model = await loadModel();
  const diagnosis = model ? diagnose(model, text, finding.id) : null;
  // One word gives the model almost nothing to read. A fixed rule, separate from the model, asks for more first. "low = mid" is long enough.
  if (diagnosis ? diagnosis.reason === "short" : text.trim().split(/\s+/).length < 3)
    return { action: "clarify", text: `“${text.trim()}” is too short for Phi to tell what you were thinking. Tell Phi in a sentence: why did your code return this speed?`, mode: "written", chosenBy: "short" };
  const seen: MentorReply["diagnosis"] = diagnosis && model ? { step: diagnosis.step, unsure: diagnosis.unsure, reason: diagnosis.reason, two: diagnosis.two, gap: diagnosis.gap, ms: diagnosis.ms, version: model.version } : undefined;
  // Two parts of the answer point to two different steps: Phi asks which one it was, naming both, instead of picking one.
  if (diagnosis?.reason === "mixed" && diagnosis.mixed) {
    const [a, b] = diagnosis.mixed.map((id) => ACTIONS[id as ActionId].name);
    return { action: "clarify", text: `Your answer points two ways: “${a}” and “${b}”. Which one was the real reason your code returned this speed?`, mode: "written", chosenBy: "diagnose", diagnosis: seen };
  }
  const local = (): MentorReply =>
    diagnosis ? { action: diagnosis.step, text: ACTIONS[diagnosis.step as ActionId].written, mode: "written", chosenBy: "diagnose", diagnosis: seen } : { action: "written", text: finding.hint, mode: "written", chosenBy: "none" };
  try {
    const response = await fetch("/api/mission-mentor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mission: MISSION, text, finding: finding.id, evidence: finding.evidence, code: source.slice(0, 1500), step: diagnosis?.step }),
    });
    if (!response.ok) return local();
    return { ...(await response.json()), diagnosis: seen };
  } catch {
    return local();
  }
}

function Visualise({ replay, data, change }: { replay: { run: CaseResult; source: string; findings?: Finding[] } | null; data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [sample, setSample] = useState<{ run: CaseResult; source: string } | null>(null);
  const shown = replay ?? sample;
  return (
    <>
      <p className="max-w-4xl text-xl leading-[1.75]">Every launch your code asked for, replayed twice: as rockets around Earth and as the gap that your search closes. Step through it, line by line.</p>
      {shown ? (
        <DualVisualiser source={shown.source} run={shown.run} answer={ANSWER} findings={replay?.findings} />
      ) : (
        <div className={`${PANEL} space-y-4`}>
          <p className="text-xl">Run your code in step 4 first, then press the replay button there.</p>
          <button
            type="button"
            className={secondaryAction}
            onClick={async () => {
              const result = await runMission(SAMPLE, FN, [CASES[0]]);
              if ("results" in result) setSample({ run: result.results[0], source: SAMPLE });
            }}
          >
            Watch the worked solution instead
          </button>
        </div>
      )}
      {!data.done.includes(4) && (
        <button type="button" className={secondaryAction} onClick={() => change({ stage: 4 })}>
          Back to Code to repair my search
        </button>
      )}
      <Next ready={data.done.includes(4) && (Boolean(shown) || data.done.includes(5))} onNext={() => change((d) => ({ stage: 6, done: addDone(d.done, 5) }))} why={data.done.includes(4) ? "Watch a replay first." : "Make your search right in step 4 first. Watching a replay does not complete it."} />
    </>
  );
}

/* 06: a planet with air, no formula and no Phi. */
function Transfer({ data, change }: { data: MissionData; change: (p: Partial<MissionData> | ((d: MissionData) => Partial<MissionData>)) => void }) {
  const [source, setSource] = useState(data.transferCode ?? TRANSFER_STARTER);
  useEffect(() => {
    if (source === (data.transferCode ?? TRANSFER_STARTER)) return;
    const timer = setTimeout(() => change({ transferCode: source }), 800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);
  const { running, run: previous, go } = useRunner(TRANSFER_FN, TRANSFER);
  // A result belongs to the code that was run. Once the code changes, the old verdict is not shown as this code's.
  const run = !running && previous?.source === source ? previous : null;
  const answered = data.transfer.some(({ correct }) => correct);
  // Phi stays out of this step until it is solved.
  usePhiContext(useMemo(() => ({ question: { id: "mission-escape-transfer", exam: true, answered } }), [answered]));
  const vela = PLANETS.vela;
  const submit = async () => {
    change({ transferCode: source });
    const { verdict, result } = await go(source);
    if (verdict.stopped) return;
    const calls = "results" in result ? result.results.reduce((sum, r) => sum + (r.calls?.length ?? 0), 0) : 0;
    if (verdict.correct) {
      track("transfer_completed", "escape-vela");
      track("mission_completed", "escape");
    }
    change((d) => ({ transfer: [...d.transfer, { at: new Date().toISOString(), correct: verdict.correct, efficient: verdict.efficient, calls, findings: verdict.findings.map(({ id }) => id), help: 0 }].slice(-30) }));
  };
  const first = data.transfer[0];
  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="max-w-3xl space-y-4 text-xl leading-[1.75]">
          <p>
            Vela is a made-up planet with air. The formula √(2GM/R) gives {escapeSpeed(vela).toFixed(2)} km/s, but that ignores the air, which slows the rocket on its way up. Now escapes(v) runs a launch through the air in small steps of time. No short formula gives the answer.
          </p>
          <p>
            We checked that faster always helps here: in a scan of 3,500 speeds from 5 to 40 km/s the result changes from False to True exactly once. So halving still works.
          </p>
          <p className="rounded bg-elevated/90 p-4 text-lg" data-testid="phi-quiet">
            Phi is quiet in this step. This is where you show what you can do alone. You can run your code as often as you like.
          </p>
        </div>
        <LaunchScene planet={vela} launch={null} label="Vela, a planet with a layer of air." testId="vela-scene" />
      </div>
      <div className="space-y-4">
        <p className="text-xl">
          Write <code className="font-mono">{TRANSFER_FN}(low, high, epsilon)</code> from the beginning.
        </p>
        <div className="overflow-hidden rounded-lg">
          <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="260px" style={{ fontSize: 17 }} aria-label="Python code for Vela" basicSetup={{ foldGutter: false, autocompletion: false }} />
        </div>
        <button type="button" className={primaryAction} onClick={submit} disabled={running} data-testid="run-transfer">
          {running ? "Running launches through the air…" : "Submit"}
        </button>
      </div>
      {run && (
        <div className={`${PANEL} space-y-4`}>
          <p className="text-2xl font-semibold" data-testid="transfer-verdict">
            {run.verdict.stopped ? STOPPED[run.verdict.stopped] : run.verdict.passed ? "Solved alone, within the launch budget." : run.verdict.correct ? "Right answers, with more launches than halving needs." : `Not yet right: ${run.verdict.findings[0]?.title.toLowerCase() ?? "check the results"}.`}
          </p>
          {!run.verdict.stopped && <Results verdict={run.verdict} hide={!run.verdict.correct} />}
          {run.verdict.correct && <p className="text-lg">With air, Vela needs {round(threshold(vela))} km/s instead of {escapeSpeed(vela).toFixed(2)} km/s.</p>}
        </div>
      )}
      <div className={`${PANEL} max-w-3xl space-y-4`}>
        <Choice
          name="monotonic"
          legend="When would this halving search give a wrong answer?"
          value={data.monotonic}
          onChange={(monotonic) => change({ monotonic })}
          options={[
            ["never", "Never: halving always works"],
            ["flip", "If some speed escapes but a faster one does not"],
            ["slow", "If each simulation takes a long time"],
          ]}
        />
        {data.monotonic && <p className="text-lg">{data.monotonic === "flip" ? "Right. Halving relies on the answer changing only once, from fail to escape. If it could change back, one test would not rule out half the gap." : "Not quite. Speed of a simulation changes the cost, not the answer. Halving needs the result to change only once as the speed grows."}</p>}
      </div>
      {first && (
        <div className={PANEL} data-testid="journal">
          <h3 className="mb-3 text-2xl font-semibold">What this mission shows about you</h3>
          <ul className="list-disc space-y-2 pl-6 text-lg">
            <li>Prediction before launching: {data.prediction ? { speed: "only speed matters", direction: "speed and direction", mass: "speed and mass", all: "speed, direction and mass" }[data.prediction.choice] : "not given"}.</li>
            <li>
              Earth search: {data.attempts.length} runs, {data.attempts.some(({ correct }) => correct) ? `first right on run ${data.attempts.findIndex(({ correct }) => correct) + 1}` : "not right yet"}. Help used: {["none", "a question from Phi", "a hint", "the worked solution"][data.help]}.
            </li>
            <li>Vela, alone: {first.correct ? "right on the first submission" : `first submission ${first.findings[0] ?? "wrong"}, ${data.transfer.some(({ correct }) => correct) ? `right on submission ${data.transfer.findIndex(({ correct }) => correct) + 1}` : "not solved yet"}`}.</li>
          </ul>
          <p className="mt-3 text-muted">Kept in this browser only, under your account or as a guest.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={secondaryAction} onClick={() => downloadReport(data)} data-testid="download-report">
              Download my learning report
            </button>
          </div>
          {(() => {
            const next = nextChallenge(
              Array.from(new Set([...data.attempts, ...data.transfer].flatMap(({ findings }) => findings))),
              data.transfer.some(({ correct }) => correct),
              data.transfer.some(({ correct, efficient }) => correct && efficient)
            );
            const practised = Array.from(new Set(data.attempts.flatMap(({ findings }) => findings))).filter((id) => practiceFor(id).length);
            return (
              <div className="mt-5 border-t border-line pt-4" data-testid="next-challenge">
                <p className="text-lg">
                  Next for you: <Link href={next.href} className={TEXT_LINK}>{next.title}</Link>. {next.why}
                </p>
                <p className="mt-2 text-lg">
                  <Link href="/prove-phi-wrong?claim=escape-mass" className={TEXT_LINK} data-testid="prove-wrong-escape">Can you prove Phi wrong?</Link> Phi claims, on purpose and wrongly, that a heavier rocket needs a higher escape speed.
                </p>
                {practised.length > 0 && (
                  <p className="mt-2 text-lg">
                    Your mistake laboratory: {practised.length} {practised.length === 1 ? "mistake has" : "mistakes have"} a practice card in a new setting. They come back on your <Link href="/review" className={TEXT_LINK}>review page</Link> tomorrow, then further apart each time you know them.
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}
      {first && <MissionFeedbackForm mission="escape-from-earth" />}
    </>
  );
}

/** A plain text report the student keeps. It holds what this browser stored, nothing more, and it is never held back for feedback. */
function downloadReport(data: MissionData) {
  const right = data.attempts.findIndex(({ correct }) => correct);
  const vela = data.transfer.findIndex(({ correct }) => correct);
  const lines = [
    "PhyCode learning report: Escape from Earth",
    `Made on ${new Date().toISOString().slice(0, 10)} from what this browser stored.`,
    "",
    `Prediction before launching: ${data.prediction?.choice ?? "not given"}.`,
    `Test launches: ${data.launches.length}.`,
    `Earth search: ${data.attempts.length} runs, ${right >= 0 ? `right on run ${right + 1}` : "not right yet"}${right >= 0 && data.attempts[right].efficient ? ", within the launch budget" : ""}.`,
    `Mistakes found by the checker: ${Array.from(new Set(data.attempts.flatMap(({ findings }) => findings))).join(", ") || "none"}.`,
    `Help used: ${["none", "a question from Phi", "a hint", "the worked solution"][data.help]}.`,
    `New planet with air, alone: ${vela >= 0 ? `right on submission ${vela + 1}${data.transfer[vela].efficient ? ", within the launch budget" : ""}` : data.transfer.length ? "not solved yet" : "not tried"}.`,
    `When halving fails: ${data.monotonic === "flip" ? "answered right" : data.monotonic ? "answered wrong" : "not answered"}.`,
    "",
    "This report shows what you did, not a grade. It contains no code and no conversation.",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "phycode-escape-from-earth-report.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The guided demo: open to everyone, clearly labelled, kept apart from the student's own progress.
 * Only the starting point is an example (steps 1 to 3 done, a search that returns the wrong end). The tests, Phi Diagnose,
 * the replay and the new planet all run for real on whatever the visitor does next.
 */
const DEMO: Partial<MissionData> = {
  stage: 4,
  done: [1, 2, 3],
  launches: [{ v: 10, degrees: 90, outcome: "falls" }, { v: 12, degrees: 90, outcome: "escapes" }],
  code: `def ${FN}(low, high, epsilon):\n    while high - low > epsilon:\n        mid = (low + high) / 2\n        if escapes(mid):\n            high = mid\n        else:\n            low = mid\n    return low\n`,
};
const DEMO_REASONS = [
  { label: "Student A", text: "When high minus low got smaller than epsilon I stopped and returned low, because it was the closest." },
  { label: "Student B", text: "Gravity always pulls things back, so I thought the lower speed was the safe answer." },
];

export default function EscapeFromEarth() {
  const router = useRouter();
  const demo = router.isReady && router.query.demo === "1";
  const { data, change, reset, ready, owner, guest, chooseGuest } = useMission(MISSION, demo ? DEMO : undefined);
  const [replay, setReplay] = useState<{ run: CaseResult; source: string; findings?: Finding[] } | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const stage = data.stage;
  const go = (n: number) => {
    change({ stage: n });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  useEffect(() => track("first_mission_started", "escape"), []);
  // ?step=code opens the Python step straight away (the home page links here after its own launches).
  // Earlier steps are not marked done: only the step shown changes, once, and the learner can go back.
  const jumped = useRef(false);
  useEffect(() => {
    if (!ready || demo || jumped.current || router.query.step !== "code") return;
    jumped.current = true;
    if (stage < 4) change({ stage: 4 });
  }, [ready, demo, router.query.step, stage, change]);
  useEffect(() => {
    top.current?.scrollIntoView({ block: "start" });
    // Only when the stage changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const goals = [
    "Launch. Find the slowest speed that escapes.",
    "Why doesn't the rocket's mass matter?",
    "Find the escape speed to 0.1 km/s in as few launches as you can.",
    "Teach your search to Python: four worlds, as few simulations as you can.",
    "Watch your code close the gap.",
    "A new planet with air. Alone.",
  ];
  return (
    <LearnFrame title="Escape from Earth" compact path={[{ name: "Missions", href: "/practice" }]} goal={goals[stage - 1]}>
      <div ref={top} className="scroll-mt-6" />
      <nav aria-label="Mission stages" className="mb-6">
        <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-base">
          {STAGES.map((name, i) => {
            const n = i + 1;
            const open = n === 1 || data.done.includes(n - 1) || data.done.includes(n);
            return (
              <li key={name} className="flex items-center gap-1">
                {i > 0 && <span aria-hidden="true" className="text-muted">·</span>}
                <button
                  type="button"
                  disabled={!open}
                  onClick={() => go(n)}
                  aria-current={stage === n ? "step" : undefined}
                  className={`min-h-[44px] rounded px-2 ${stage === n ? "font-semibold text-link underline decoration-action decoration-2 underline-offset-8" : open ? "hover:text-link" : "text-muted/60"}`}
                >
                  <span className="mr-1 font-mono text-sm text-muted">{n}</span>
                  {SHORT[i]}
                  <span className="sr-only">: {name}</span>
                  {data.done.includes(n) && <span className="ml-1" aria-label="done">✓</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
      {demo && (
        <div role="note" className="mb-6 max-w-4xl rounded border border-action p-4 text-lg" data-testid="demo-banner">
          <p>
            <strong>Guided demo, with example progress.</strong> Steps 1 to 3 are marked done and the code is an example search that returns the wrong end of the gap. Press <em>Run the tests</em>, then tell Phi why, in your own words or with an example reason. The tests, Phi Diagnose and the replay are real, the same as for everyone. Your own progress is kept apart.
          </p>
          <p className="mt-2 flex flex-wrap gap-4 text-base">
            <button type="button" className={TEXT_LINK} onClick={() => { reset(); setReplay(null); }}>Start the demo again</button>
            <Link href="/mission/escape-from-earth" className={TEXT_LINK}>Leave the demo and start the mission from the beginning</Link>
          </p>
        </div>
      )}
      {ready && guest && (
        <div role="alert" className="mb-6 max-w-3xl rounded border border-action p-4" data-testid="guest-choice">
          <p className="text-lg">
            Before you signed in, you got to step {guest.stage} of this mission as a guest. Your account already has its own progress (step {data.stage}). Which one should this account keep? The other is removed.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className={primaryAction} onClick={() => chooseGuest(false)}>Keep my account&apos;s progress</button>
            <button type="button" className={secondaryAction} onClick={() => chooseGuest(true)}>Use the guest progress</button>
          </div>
        </div>
      )}
      {!ready ? (
        <p className="text-xl text-muted">Loading your mission…</p>
      ) : (
        <Stage key={`${owner}:${guest ? 1 : 0}`} n={stage} title={STAGES[stage - 1]}>
          {stage === 1 && <Discover data={data} change={change} />}
          {stage === 2 && <Understand data={data} change={change} />}
          {stage === 3 && <DiscoverAlgorithm data={data} change={change} />}
          {stage === 4 && (
            <Implement
              data={data}
              change={change}
              examples={demo ? DEMO_REASONS : undefined}
              onReplay={(run, source, findings, correct) => {
                setReplay({ run, source, findings });
                // Watching the replay of a wrong run is investigating, not solving: the code step stays open.
                change((d) => ({ stage: 5, done: correct ? addDone(d.done, 4) : d.done }));
              }}
            />
          )}
          {stage === 4 && <TwoStudents open={demo} />}
          {stage === 5 && <Visualise replay={replay} data={data} change={change} />}
          {stage === 6 && <Transfer data={data} change={change} />}
        </Stage>
      )}
      <footer className="mt-16 flex flex-wrap items-center gap-6 border-t border-line/40 pt-6 text-lg">
        <Link href="/learn/gravitation/inverse-square" className={TEXT_LINK}>
          The chapter: the inverse square law
        </Link>
        <Link href="/experiment/gravity" className={TEXT_LINK}>
          The experiment: gravity and distance
        </Link>
        <Link href="/films#film-one-launch-512-answers" className={TEXT_LINK}>
          The film: One Launch, 512 Answers
        </Link>
        <Link href="/review#today" className={TEXT_LINK}>
          Your Journal
        </Link>
        <ReportProblem className="text-muted underline" />
        <button type="button" className="ml-auto text-muted underline" onClick={() => {
            if (!confirm("Start the mission again? Your launches, code and results in this browser are removed.")) return;
            setReplay(null);
            reset();
          }}>
          Start the mission again
        </button>
      </footer>
    </LearnFrame>
  );
}
