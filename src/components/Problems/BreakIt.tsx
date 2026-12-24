import { demoDid } from "@/problems/demo";
import { useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { runMission } from "@/mission/run";
import { correct, show, type Problem, type TestCase, type Value } from "@/problems/catalog";
import { judge, probes, sizeOf, smallerCases, type Verdict } from "@/problems/breaker";

type Run = { results?: { result?: Value | null; error?: string }[]; error?: string; status?: string };

const call = (p: Problem, t: TestCase) => `${p.fn}(${t.args.map((a) => show(a)).join(", ")})${t.object !== undefined ? `  # sample density ${show(t.object)}` : ""}`;
const said = (got: Value | null | undefined, error?: string) => (error ? `stopped with an error: ${error}` : `returned ${show(got)}`);

/**
 * After code passes the tests: try cases at the edges of the limits, random cases and rules the physics must obey,
 * then shrink a failure to a smaller case. Runs the learner's code in the same browser worker as Submit.
 */
export default function BreakIt({ p, source, onWatch }: { p: Problem; source: string; onWatch?: (test: TestCase, answer: number) => void }) {
  const [state, setState] = useState<"idle" | "running" | Verdict>("idle");

  const start = async () => {
    setState("running");
    demoDid("challenge");
    const list = probes(p);
    const run = await runMission<Run>(source, p.fn, list.map((q) => ({ args: q.test.args, object: q.test.object })), 60);
    if (run.status === "cancelled") return setState("idle");
    if (run.error || !run.results) return setState({ kind: "stopped", tried: list.length, error: run.error ?? "The run gave no answers." });
    const found = judge(p, list, run.results);
    if (!found) {
      const count = (k: string) => list.filter((q) => q.kind === k).length;
      return setState({ kind: "held", tried: list.length, edges: count("edge"), random: count("random"), rules: count("rule") });
    }
    // A wrong answer: look for a smaller case that is still wrong, a few rounds at most.
    let smaller: { test: TestCase; got: Value | null | undefined; error?: string; want: Value } | undefined;
    if (!found.probe.rule) {
      let at = found.probe.test;
      for (let round = 0; round < 4; round++) {
        const next = smallerCases(p, at);
        if (!next.length) break;
        const res = await runMission<Run>(source, p.fn, next.map((t) => ({ args: t.args, object: t.object })), 60);
        if (res.error || !res.results) break;
        const still = next
          .map((t, i) => ({ test: t, got: res.results![i]?.result, error: res.results![i]?.error, want: p.expected(t) }))
          .filter((c) => c.error || !correct(p, c.got, c.test))
          .sort((a, b) => sizeOf(a.test) - sizeOf(b.test))[0];
        if (!still || sizeOf(still.test) >= sizeOf(at)) break;
        smaller = still;
        at = still.test;
      }
    }
    setState({ kind: "broken", tried: list.length, found, smaller });
  };

  return (
    <div className="space-y-2 border-l-2 border-action pl-3" data-testid="break-it">
      {state === "idle" && (
        <>
          <button type="button" className={secondaryAction} onClick={start} data-testid="break-start">
            Try to break my solution
          </button>
          <p className="text-base text-muted">Passing the tests is not proof. Phi tries cases the tests did not: the edges of the limits, random cases, and rules the physics must obey.</p>
        </>
      )}
      {state === "running" && (
        <p className="text-lg" role="status" data-testid="break-running">
          Phi is trying new cases on your code…
        </p>
      )}
      {typeof state === "object" && (
        <div className="space-y-2 text-lg" role="status" data-testid="break-result">
          {state.kind === "held" && (
            <>
              <p className="font-semibold">Phi could not break it.</p>
              <p>
                Phi tried {state.tried} new cases: {state.edges} at the edges of the limits, {state.random} random ones and {state.rules} checks of rules that must hold. None broke your solution. That is good evidence, not a proof.
              </p>
              {probes(p).find((q) => q.rule) && <p>One rule it checked: {probes(p).find((q) => q.rule)!.why}</p>}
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
                Your solution passed every test, but Phi found a case where it fails.
              </p>
              {state.found.base ? (
                <>
                  <pre className="overflow-x-auto rounded bg-black/30 p-2 text-base">
                    {call(p, state.found.base.test)} {"→"} {show(state.found.base.got)}
                    {"\n"}
                    {call(p, state.found.probe.test)} {"→"} {show(state.found.got)}
                  </pre>
                  <p>
                    <strong>The rule it breaks:</strong> {state.found.probe.why}
                  </p>
                  {!correct(p, state.found.base.got, state.found.base.test) ? (
                    <p>The first answer is the wrong one: the right answer is {show(p.expected(state.found.base.test))}.</p>
                  ) : (
                    !correct(p, state.found.got, state.found.probe.test) && <p>The second answer is the wrong one: the right answer is {show(state.found.want)}.</p>
                  )}
                </>
              ) : (
                <>
                  <pre className="overflow-x-auto rounded bg-black/30 p-2 text-base">{call(p, state.found.probe.test)}</pre>
                  <p>
                    Your function {said(state.found.got, state.found.error)}. The right answer is {show(state.found.want)}.
                  </p>
                  <p>
                    <strong>Why this case:</strong> {state.found.probe.why}
                  </p>
                  {state.smaller && (
                    <p data-testid="break-smaller">
                      A smaller case that still fails: <code>{call(p, state.smaller.test)}</code> {said(state.smaller.got, state.smaller.error)}, not {show(state.smaller.want)}.
                    </p>
                  )}
                </>
              )}
              {(() => {
                const shown = state.found.base && !correct(p, state.found.base.got, state.found.base.test) ? state.found.base : state.smaller ?? { test: state.found.probe.test, got: state.found.got };
                return onWatch && typeof shown.got === "number" && typeof p.expected(shown.test) === "number" ? (
                  <button type="button" className={secondaryAction} onClick={() => onWatch(shown.test, shown.got as number)} data-testid="break-watch">
                    ▶ Watch this case in the replay
                  </button>
                ) : null;
              })()}
              <p>Can you explain why it fails? Phi gives the same case every time, so you can check your fix against it.</p>
            </>
          )}
          <p className="text-base text-muted">
            These cases come from rules written for this problem, the same reference as the hidden tests, not from an AI model. Your sunflower does not change.
          </p>
        </div>
      )}
    </div>
  );
}
