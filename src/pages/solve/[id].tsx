import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { python } from "@codemirror/lang-python";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { runMission } from "@/mission/run";
import { correct, problem, PROBLEMS, show, type Problem, type TestCase, type Value } from "@/problems/catalog";
import { useProblems } from "@/problems/store";
import { track } from "@/pilot/store";
import CaseWorld from "@/components/Labs/CaseWorld";
import { canStage } from "@/labs/cases";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-64 rounded bg-surface" /> });
const EXTENSIONS = [python()];
/** A binary search needs about 30 experiments at most here; more means it does not halve. */
const MAX_EXPERIMENTS = 60;

interface CaseOutcome {
  test: TestCase;
  hidden: boolean;
  got?: Value | null;
  error?: string;
  line?: number;
  ok: boolean;
  calls?: number;
}
type Outcome = { kind: "run" | "submit"; cases: CaseOutcome[]; error?: string; line?: number; source: string };

/** The argument names of the signature, zipped with a test's numbers, for the world that plays it. */
const inputsOf = (p: Problem, t: TestCase) => {
  const names = /\((.*)\)/.exec(p.signature)?.[1].split(",").map((n) => n.trim()) ?? [];
  return Object.fromEntries(names.map((n, i) => [n, t.args[i]]).filter(([, v]) => typeof v === "number")) as Record<string, number>;
};
const args = (t: TestCase) => t.args.map((a) => show(a as Value)).join(", ");

export default function SolvePage() {
  const router = useRouter();
  const p = router.isReady ? problem(String(router.query.id)) : undefined;
  if (router.isReady && (!p || p.mission))
    return (
      <LearnFrame title="Problem not found">
        <p className="text-lg">
          {p?.mission ? (
            <Link href={p.mission.href} className={TEXT_LINK}>This problem is part of a mission. Open it there.</Link>
          ) : (
            <Link href="/problems" className={TEXT_LINK}>See all problems</Link>
          )}
        </p>
      </LearnFrame>
    );
  if (!p) return null;
  return <Solve key={p.id} p={p} />;
}

function Solve({ p }: { p: Problem }) {
  const { data, change, ready, solved } = useProblems();
  const [source, setSource] = useState(p.starter);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [hint, setHint] = useState(false);
  const index = PROBLEMS.indexOf(p);
  const next = PROBLEMS.slice(index + 1).find((q) => !solved(q.id)) ?? PROBLEMS.find((q) => q !== p && !solved(q.id));

  // The saved draft, once the learner's own copy is read; and this problem becomes the one to continue.
  useEffect(() => {
    if (!ready || loaded) return;
    setSource(data.code[p.id] ?? p.starter);
    setLoaded(true);
    change((d) => ({ ...d, last: p.id }));
  }, [ready, loaded, data.code, p, change]);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => change((d) => ({ ...d, code: { ...d.code, [p.id]: source } })), 800);
    return () => clearTimeout(timer);
  }, [source, loaded, p.id, change]);

  const go = async (kind: "run" | "submit") => {
    setBusy(true);
    setHint(false);
    const cases: { test: TestCase; hidden: boolean }[] = [...p.examples.map((e) => ({ test: { args: e.args, object: e.object }, hidden: false })), ...(kind === "submit" ? p.tests.map((test) => ({ test, hidden: true })) : [])];
    const result = await runMission<{ results?: { result?: Value | null; error?: string; line?: number; calls?: unknown[] }[]; error?: string; line?: number; status?: string }>(
      source,
      p.fn,
      cases.map(({ test }) => ({ args: test.args, object: test.object })),
      MAX_EXPERIMENTS,
    );
    setBusy(false);
    if (result.status === "cancelled") return;
    const out: Outcome = {
      kind,
      source,
      error: result.error,
      line: result.line,
      cases: (result.results ?? []).map((r, i) => ({ ...cases[i], got: r.result, error: r.error, line: r.line, calls: r.calls?.length, ok: !r.error && correct(p, r.result, cases[i].test) })),
    };
    setOutcome(out);
    const n = Object.keys(data.code).length;
    track("code_executed", `problem-${p.id}-${kind}-${n}`);
    const all = !out.error && out.cases.length === cases.length && out.cases.every((c) => c.ok);
    if (kind === "submit" && all) {
      track("code_repaired", `problem-${p.id}`);
      change((d) => ({ ...d, solved: d.solved.includes(p.id) ? d.solved : [...d.solved, p.id] }));
    } else if (kind === "submit") track("incorrect_attempt", `problem-${p.id}`);
  };

  const first = outcome?.cases.find((c) => !c.ok);
  const passed = outcome && !outcome.error && outcome.cases.length > 0 && !first;
  const stale = outcome && outcome.source !== source;
  return (
    <LearnFrame title={p.title} path={[{ name: "Problems", href: "/problems" }]} compact>
      <Head>
        <title>{`${p.title} - PhyCode problems`}</title>
      </Head>
      <div className="grid gap-8 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <section aria-label="The problem" className="space-y-4 text-lg">
          <p className="text-sm text-muted">
            {p.difficulty} · {p.idea} {ready && solved(p.id) && <span className="text-link">· Solved</span>}
          </p>
          <p className="text-xl">{p.situation}</p>
          {p.statement.map((s) => (
            <p key={s}>{s}</p>
          ))}
          <p>
            Write <code className="rounded bg-paper px-1.5 font-mono">{p.signature}</code>.
          </p>
          <h2 className="pt-2 text-2xl">Examples</h2>
          {p.examples.map((e, i) => (
            <div key={i} className="rounded bg-paper p-4 font-mono text-base">
              <p>
                {p.fn}({args({ args: e.args })}){e.object ? `  # sample density ${e.object}` : ""}
              </p>
              <p className="text-link">→ {e.out}</p>
              <p className="mt-1 font-sans text-ink/85">{e.why}</p>
            </div>
          ))}
          <h2 className="pt-2 text-2xl">Limits</h2>
          <ul className="list-disc space-y-1 pl-6">
            {p.limits.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
        <section aria-label="Your code" className="space-y-4">
          <CodeMirror value={source} onChange={setSource} theme={editorTheme} extensions={EXTENSIONS} minHeight="300px" style={{ fontSize: 17 }} aria-label="Python code" basicSetup={{ foldGutter: false, autocompletion: false }} />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={secondaryAction} disabled={busy} onClick={() => go("run")} data-testid="problem-run">
              {busy ? "Running…" : "Run the examples"}
            </button>
            <button type="button" className={primaryAction} disabled={busy} onClick={() => go("submit")} data-testid="problem-submit">
              Submit
            </button>
            <button type="button" className="underline decoration-action underline-offset-4" onClick={() => { setSource(p.starter); setOutcome(null); }}>
              Start again
            </button>
          </div>
          <div aria-live="polite" data-testid="problem-result">
            {outcome && (
              <div className={`${PANEL} space-y-3`}>
                {stale && <p className="text-sm text-muted">This result is for the code before your last change.</p>}
                {outcome.error ? (
                  <p>
                    <strong>Python stopped{outcome.line ? ` on line ${outcome.line}` : ""}:</strong> {outcome.error}
                  </p>
                ) : passed ? (
                  <>
                    <p className="text-xl font-semibold text-link">
                      {outcome.kind === "submit" ? `Accepted: all ${outcome.cases.length} tests pass.` : `Both examples pass. Submit to run the ${p.tests.length} hidden tests.`}
                    </p>
                    {outcome.kind === "submit" && (
                      <div className="flex flex-wrap gap-4">
                        {next ? (
                          <Link href={next.mission?.href ?? `/solve/${next.id}`} className={primaryAction} data-testid="problem-next">
                            Next problem: {next.title}
                          </Link>
                        ) : (
                          <p>You have solved every problem here.</p>
                        )}
                        <Link href="/problems" className={TEXT_LINK}>All problems</Link>
                      </div>
                    )}
                  </>
                ) : (
                  first && (
                    <>
                      <p className="text-xl font-semibold">
                        {outcome.cases.filter((c) => c.ok).length} of {outcome.cases.length} pass. {first.hidden ? "A hidden test fails:" : "An example fails:"}
                      </p>
                      <p className="font-mono">
                        {p.fn}({args(first.test)}){first.test.object ? `  # ${first.hidden ? "hidden" : "sample"} density ${first.test.object}` : ""}
                      </p>
                      {first.error ? (
                        <p>
                          Python stopped{first.line ? ` on line ${first.line}` : ""}: {first.error}
                        </p>
                      ) : (
                        <p>
                          Your function returned <span className="font-mono">{show(first.got)}</span>. Expected <span className="font-mono">{show(p.expected(first.test))}</span>
                          {p.check && p.id === "floating-fluid" ? " or a little above, within epsilon" : ""}.
                          {first.calls ? ` It used ${first.calls} experiments.` : ""}
                        </p>
                      )}
                      {!first.error && canStage(p.world) && typeof p.expected(first.test) === "number" ? (
                        <CaseWorld world={p.world!} inputs={inputsOf(p, first.test)} answer={first.got} expected={p.expected(first.test) as number} />
                      ) : p.world && (
                        <p className="text-base text-muted">
                          <Link href={`/experiment/${p.world}`} className="underline decoration-action underline-offset-4">Open the {p.world.replace(/-/g, " ")} world in the Laboratory</Link> to try these numbers by hand.
                        </p>
                      )}
                      {hint ? (
                        <p className="rounded bg-paper p-4" data-testid="problem-hint">
                          <span className="text-sm text-muted">Hint, written by hand:</span> {p.hint}
                        </p>
                      ) : (
                        <button type="button" className={secondaryAction} onClick={() => { setHint(true); track("hint_requested", `problem-${p.id}`); }}>
                          Show a hint
                        </button>
                      )}
                    </>
                  )
                )}
              </div>
            )}
          </div>
          <p className="text-sm text-muted">Your code runs in this browser, in Python (Skulpt), with no server. Drafts are kept in this browser.</p>
          {next && !passed && (
            <p>
              <Link href={next.mission?.href ?? `/solve/${next.id}`} className={TEXT_LINK}>Skip to the next problem: {next.title}</Link>
            </p>
          )}
        </section>
      </div>
    </LearnFrame>
  );
}
