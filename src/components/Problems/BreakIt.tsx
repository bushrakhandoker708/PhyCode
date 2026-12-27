import { demoDid } from "@/problems/demo";
import { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { runMission } from "@/mission/run";
import { correct, show, type Problem, type TestCase, type Value } from "@/problems/catalog";
import { borders, covered, judge, probes, shrink, wrongOf, type Border, type Runner, type Verdict } from "@/problems/breaker";

type Run = { results?: { result?: Value | null; error?: string }[]; error?: string; status?: string };

const call = (p: Problem, t: TestCase) => `${p.fn}(${t.args.map((a) => show(a)).join(", ")})${t.object !== undefined ? `  # sample density ${show(t.object)}` : ""}`;
const said = (got: Value | null | undefined, error?: string) => (error ? `stopped with an error: ${error}` : `returned ${show(got)}`);
const names = (p: Problem) => (/\((.*)\)/.exec(p.signature)?.[1] ?? "").split(",").map((n) => n.trim());
const short = (x: number) => String(Number(x.toPrecision(4)));

/** The last case that broke a version of the learner's code, so that the repair is checked against it first. Kept until the page is reloaded. */
const broke: Record<string, TestCase> = {};

/** "With m = 1, it was wrong at every v tried from about 60 to 100." */
function Where({ p, test, at }: { p: Problem; test: TestCase; at: Border }) {
  const name = names(p);
  const others = test.args.map((x, i) => (i === at.arg ? null : `${name[i]} = ${show(x)}`)).filter(Boolean);
  return (
    <p data-testid="break-border">
      {others.length ? `With ${others.join(" and ")}, it` : "It"} was wrong at every {name[at.arg]} Phi tried from about {short(at.from)} to {short(at.to)}
      {at.open[0] === at.open[1] ? "." : at.open[1] ? `, the largest allowed. Below ${short(at.from)} the answers are correct.` : `. Above ${short(at.to)} the answers are correct.`}
    </p>
  );
}

/**
 * Break My Algorithm: after code passes the tests, look for the smallest situation where it still fails, show it, and let the learner
 * explain it before the right answer is told. Runs the learner's code in the same browser worker as Submit.
 */
export default function BreakIt({ p, source, onWatch }: { p: Problem; source: string; onWatch?: (test: TestCase, answer: number) => void }) {
  const [state, setState] = useState<"idle" | "running" | Verdict>("idle");
  const [step, setStep] = useState("Phi is trying new cases on your code…");
  const [told, setTold] = useState(false);
  const [survived, setSurvived] = useState<TestCase | null>(null);

  const start = async () => {
    setState("running");
    setTold(false);
    demoDid("challenge");
    let cancelled = false;
    const run: Runner = async (tests) => {
      const out = await runMission<Run>(source, p.fn, tests.map((t) => ({ args: t.args, object: t.object })), 60);
      cancelled ||= out.status === "cancelled";
      return out.error || !out.results ? null : out.results;
    };
    const list = probes(p, 24, source);
    const before = broke[p.id];
    if (before) list.push({ test: before, kind: "edge", why: "This case broke your last version." });
    const first = await runMission<Run>(source, p.fn, list.map((q) => ({ args: q.test.args, object: q.test.object })), 60);
    if (first.status === "cancelled") return setState("idle");
    if (first.error || !first.results) return setState({ kind: "stopped", tried: list.length, error: first.error ?? "The run gave no answers." });
    const found = judge(p, list, first.results);
    if (!found) {
      setSurvived(before ?? null);
      demoDid("held");
      return setState({ kind: "held", tried: list.length, covered: covered(list) });
    }
    setStep("Phi found a case where it fails, and is looking for the smallest one…");
    const smallest = await shrink(p, wrongOf(p, found), run);
    const where = cancelled ? [] : await borders(p, smallest, run);
    if (cancelled) return setState("idle");
    broke[p.id] = smallest.test;
    setState({ kind: "broken", tried: list.length, found, smallest, borders: where });
    demoDid("broken");
  };

  return (
    <div className="space-y-2 border-l-2 border-action pl-3" data-testid="break-it">
      {state === "idle" && (
        <>
          <p className="text-lg font-semibold">Your algorithm passed every test. Can it survive an unusual situation?</p>
          <button type="button" className={secondaryAction} onClick={start} data-testid="break-start">
            Try to break my solution
          </button>
          <p className="text-base text-muted">Phi tries what the tests did not: zero, the ends of the limits, fractions, situations that are only just possible, numbers from your own code, and rules the physics must obey.</p>
        </>
      )}
      {state === "running" && (
        <p className="text-lg" role="status" data-testid="break-running">
          {step}
        </p>
      )}
      {typeof state === "object" && (
        <div className="space-y-2 text-lg" role="status" data-testid="break-result">
          {state.kind === "held" && (
            <>
              <p className="font-semibold">Phi could not break it.</p>
              {survived && <p data-testid="break-survived">The case that broke your last version, <code className="break-words">{call(p, survived)}</code>, is right now.</p>}
              <p>Phi tried {state.tried} new cases, and your answers were right in all of them. That is good evidence, not a proof.</p>
              <ul className="list-disc pl-6 text-base" data-testid="break-covered">
                {state.covered.map(({ name, count }) => (
                  <li key={name}>
                    {name}: {count}
                  </li>
                ))}
              </ul>
              <p className="text-base text-muted">A case can be in more than one line.</p>
            </>
          )}
          {state.kind === "stopped" && (
            <>
              <p className="font-semibold">Your code stopped on the new cases.</p>
              <p>{state.error}</p>
            </>
          )}
          {state.kind === "broken" && (
            <>
              <p className="font-semibold" data-testid="break-found">
                Your solution passed every test, but Phi found a case where it fails. Can you explain why?
              </p>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded bg-black/30 p-2 text-base" data-testid="break-smaller">
                {call(p, state.smallest.test)}
              </pre>
              <p>
                Your function {said(state.smallest.got, state.smallest.error)}. That is not right. This is the smallest failing case Phi could find.
              </p>
              <div className="flex flex-wrap gap-3">
                {onWatch && typeof state.smallest.got === "number" && typeof state.smallest.want === "number" && (
                  <button type="button" className={secondaryAction} onClick={() => onWatch(state.smallest.test, state.smallest.got as number)} data-testid="break-watch">
                    ▶ Watch this case in the replay
                  </button>
                )}
                {!told && (
                  <button type="button" className={secondaryAction} onClick={() => setTold(true)} data-testid="break-tell">
                    Show what Phi knows
                  </button>
                )}
              </div>
              {told && (
                <div className="space-y-2" data-testid="break-told">
                  <p>The right answer is {show(state.smallest.want)}.</p>
                  {state.borders.map((at) => (
                    <Where key={at.arg} p={p} test={state.smallest.test} at={at} />
                  ))}
                  {state.found.probe.kind !== "random" && (
                    <p>
                      <strong>{state.found.probe.rule ? "How Phi noticed, a rule that must hold:" : "How Phi noticed:"}</strong> {state.found.probe.why}
                    </p>
                  )}
                </div>
              )}
              <p>Change your code and submit again. Phi will try this case again.</p>
            </>
          )}
          <p className="text-base text-muted">
            These cases come from rules written for this problem and from the same reference as the hidden tests, not from an AI model. Your sunflower does not change.
          </p>
        </div>
      )}
    </div>
  );
}
