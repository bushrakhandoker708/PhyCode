import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import { LOOK, MotionGraphs, MotionScene, ORDER } from "@/components/Learn/MotionView";
import { Player, useClock } from "@/components/Learn/scenes/kit";
import { checkableMotion, checkMotion, pythonForMotion, readMotion, sample, valueAt, type Motion } from "@/learn/calculus";
import { findEquation } from "@/learn/equations";
import { ReadError, show, type Env } from "@/learn/expr";
import { runPython } from "@/learn/python";
import { useLearn } from "@/learn/store";

const EXAMPLES = ["x = 5t + 2t²", "h = 20 + 15t - 4.9t²", "x = A sin(w t)", "x = 4e^(-t/2) cos(3t)", "v = 3t² - 12t"];
const PARTS = 240;
const THINGS: Record<string, [number, number, number]> = { w: [0.5, 6, 2], p: [0, 6.3, 0], g: [1.6, 25, 9.8], a: [-5, 5, 2], A: [0, 10, 3] };

function read(text: string): { motion: Motion } | { error: string } {
  try {
    return { motion: readMotion(text) };
  } catch (error) {
    return { error: error instanceof ReadError ? error.message : "PhyCode cannot read this." };
  }
}

/** One typed equation becomes three graphs, a motion, the steps of the derivative and a program. */
export default function MotionPage() {
  const router = useRouter();
  const { visit } = useLearn();
  const asked = typeof router.query.eq === "string" ? router.query.eq.slice(0, 160) : "";
  const [text, setText] = useState(EXAMPLES[1]);
  const [shown, setShown] = useState(EXAMPLES[1]);
  const [error, setError] = useState("");
  const [env, setEnv] = useState<Env>({});
  const [until, setUntil] = useState(5);
  const [ran, setRan] = useState<{ ok: boolean; text: string } | "busy" | null>(null);

  const open = (next: string) => {
    setText(next);
    const result = read(next);
    if ("error" in result) return setError(result.error);
    setError("");
    setShown(next);
  };
  useEffect(() => {
    if (asked) open(asked);
  }, [asked]);
  useEffect(() => void visit({ href: "/experiment/motion", title: "My own motion", detail: "Experiment" }), [visit]);

  const motion = useMemo(() => {
    const result = read(shown);
    return "motion" in result ? result.motion : null;
  }, [shown]);
  const letters = motion?.letters.join(" ") ?? "";
  useEffect(() => setEnv((old) => Object.fromEntries(letters.split(" ").filter(Boolean).map((name) => [name, old[name] ?? THINGS[name]?.[2] ?? 2]))), [letters]);
  const ready = motion && motion.letters.every((name) => name in env);
  const track = useMemo(() => (ready ? sample(motion, env, until, PARTS) : null), [motion, env, until, ready]);
  const check = useMemo(() => (ready ? checkMotion(motion, env, until) : null), [motion, env, until, ready]);
  const python = useMemo(() => (ready ? pythonForMotion(motion, env, until) : ""), [motion, env, until, ready]);
  useEffect(() => setRan(null), [python]);
  const clock = useClock(until, `${shown}${JSON.stringify(env)}${until}`, until * 0.4);
  const index = Math.round((clock.time / until) * PARTS);
  const known = useMemo(() => findEquation(shown), [shown]);

  const run = async () => {
    if (!track || !motion) return;
    setRan("busy");
    const at = [1, 2, 3, 4, 5].map((i) => (i * PARTS) / 5);
    // The checker runs the functions alone. The loop that prints is left for the student's own Python.
    const { source, names } = checkableMotion(motion, env);
    const results = [];
    for (const name of names) results.push(await runPython(source, name, at.map((i) => [track.t[i]])));
    const broken = results.find((result): result is { error: string } => "error" in result);
    if (broken) return setRan({ ok: false, text: `Python stopped: ${broken.error}` });
    const total = names.length * at.length;
    const apart = results.flatMap((result, row) => ("values" in result ? result.values.map((value, i) => [value, track[names[row]][at[i]]] as const) : [])).filter(([a, b]) => b === null || Math.abs(a - b) > 1e-3 * Math.max(1, Math.abs(b)));
    const skipped = ORDER.filter((name) => !names.includes(name)).map((name) => LOOK[name].name.toLowerCase());
    const note = skipped.length ? ` The ${skipped.join(" and ")} is added up in small steps, so run that part in your own Python.` : "";
    setRan(apart.length ? { ok: false, text: `${apart.length} of ${total} values differ from the graphs.${note}` } : { ok: true, text: `Python gives the same ${total} values as the graphs.${note}` });
  };

  return (
    <LearnFrame title="Your own motion" lead="Type how something moves. PhyCode draws it, moves it, finds the speed step by step and writes the Python." path={[{ name: "Experiment", href: "/experiment" }]} goal="See how position, speed and acceleration belong together in your own equation.">
      <form onSubmit={(event) => (event.preventDefault(), open(text))} className="max-w-4xl">
        <label htmlFor="motion" className="text-xl">Your equation, with t for time</label>
        <div className="mt-3 flex flex-wrap gap-3">
          <input id="motion" value={text} onChange={(event) => (setText(event.target.value), setError(""))} maxLength={160} autoComplete="off" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby="motion-error" className="min-h-[56px] min-w-0 flex-1 basis-72 rounded border border-[#8D824F] bg-paper px-4 font-mono text-xl" />
          <button type="submit" className={`${primaryAction} !min-h-[56px] text-lg`}>Show it</button>
        </div>
        <p id="motion-error" role="alert" className="mt-3 text-lg text-amber empty:hidden">{error}</p>
        <div className="mt-3 flex flex-wrap gap-x-5">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" onClick={() => open(example)} aria-pressed={shown === example} className="min-h-[44px] font-mono text-link underline underline-offset-4">
              {example}
            </button>
          ))}
        </div>
      </form>

      {motion && track && (
        <>
          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.9fr)_minmax(19rem,1fr)] xl:gap-12">
            <div className="min-w-0 space-y-5">
              <MotionScene motion={motion} track={track} index={index} />
              <Player clock={clock} length={until} />
              <MotionGraphs track={track} index={index} onMove={(i) => clock.scrub(track.t[i])} letter={motion.given === "position" ? motion.letter : "x"} />
              <p className="max-w-prose text-lg">
                The dashed line on one graph is as steep as the value on the graph below it. The shaded area under the velocity is how far it moved{motion.position && (valueAt(motion.position, { ...env, t: 0 }) ?? 0) !== 0 ? " from its starting place" : ""}.
                {motion.given !== "position" && " The equation does not say where it starts, so the position begins at 0."}
              </p>
            </div>
            <section className={`${PANEL} space-y-8 self-start`} aria-label="The three quantities">
              {ORDER.map((id) => {
                const node = motion[id];
                return (
                  <div key={id} data-testid={`motion-${id}`}>
                    <h2 className="font-sans text-lg font-semibold" style={{ color: LOOK[id].color }}>{LOOK[id].name}{motion.given === id && <span className="font-normal text-muted">, as you typed it</span>}</h2>
                    <p className="mt-1 overflow-x-auto py-1 text-3xl">
                      {node ? <Maths left={id === "position" ? motion.letter : id === "velocity" ? "v" : "a"} right={node} /> : <span className="text-lg text-muted">Added up from the graph below it</span>}
                    </p>
                  </div>
                );
              })}
              {motion.letters.map((name) => {
                const [min, max] = THINGS[name] ?? [-10, 10];
                return (
                  <label key={name} className="block text-lg">
                    <span className="flex justify-between"><Maths right={name} /><span className="font-mono">{show(env[name])}</span></span>
                    <input type="range" aria-label={name} min={min} max={max} step={0.1} value={env[name]} onChange={(event) => setEnv({ ...env, [name]: Number(event.target.value) })} className="h-11 w-full cursor-pointer accent-link" />
                  </label>
                );
              })}
              <label className="block text-lg">
                <span className="flex justify-between">Show until <span className="font-mono">{until} s</span></span>
                <input type="range" min={1} max={30} value={until} onChange={(event) => setUntil(Number(event.target.value))} className="h-11 w-full cursor-pointer accent-link" />
              </label>
              {known.kind === "match" && (
                <Link href={`/experiment/${known.equation.id}`} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">This is “{known.equation.title}”. Open its experiment</Link>
              )}
            </section>
          </div>

          {motion.steps.length > 0 && (
            <section className="mt-20" aria-labelledby="steps">
              <h2 id="steps" className="text-5xl">Step by step</h2>
              <p className="mt-3 max-w-prose text-lg">The derivative says how fast something changes. The derivative of the position is the velocity. The derivative of the velocity is the acceleration.</p>
              <div className="mt-8 grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-2">
                {motion.steps.map(({ from, to, steps }) => (
                  <div key={to} data-testid={`steps-${to}`}>
                    <h3 className="text-3xl">From {from} to {to}</h3>
                    <ol className="mt-5 space-y-7">
                      {steps.map((step, i) => (
                        <li key={i} className="flex gap-4">
                          <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-elevated font-semibold">{i + 1}</span>
                          <div className="min-w-0">
                            <p className="text-lg font-semibold">{step.rule}</p>
                            <p className="text-muted">{step.why}</p>
                            <p className="mt-2 overflow-x-auto py-1 text-2xl">
                              <Maths derivative right={step.of} equals={step.gives} />
                            </p>
                          </div>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-6 rounded-lg bg-surface/85 px-6 py-5 text-3xl"><Maths left={to === "velocity" ? "v" : "a"} right={motion[to]!} /></p>
                  </div>
                ))}
              </div>
              {check && check.points > 0 && (
                <p className={`mt-8 text-lg ${check.agrees ? "text-success" : "text-danger"}`} role="status" data-testid="motion-check">
                  {check.agrees ? `Checked: at ${check.points} moments the result has the same steepness as the curve itself.` : "The result does not fit the steepness of the curve. Do not trust these steps, and please report this equation."}
                </p>
              )}
            </section>
          )}

          <section className="mt-20 max-w-4xl" aria-labelledby="program">
            <h2 id="program" className="text-5xl">In Python</h2>
            <pre className="night mt-6 overflow-x-auto rounded-lg bg-paper p-6 font-mono text-base leading-relaxed" data-testid="motion-python">{python}</pre>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <button type="button" onClick={run} disabled={ran === "busy"} className={secondaryAction}>{ran === "busy" ? "Running…" : "Run it and compare"}</button>
              <p role="status" className={ran && ran !== "busy" ? (ran.ok ? "text-success" : "text-danger") : ""}>{ran && ran !== "busy" && ran.text}</p>
            </div>
          </section>
        </>
      )}
    </LearnFrame>
  );
}
