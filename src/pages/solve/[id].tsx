import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import { EditorView, Decoration } from "@codemirror/view";
import { StateEffect, StateField, EditorSelection } from "@codemirror/state";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { runMission } from "@/mission/run";
import { correct, LISTED, problem, show, type Problem, type TestCase, type Value } from "@/problems/catalog";
import { explainError, NO_RETURN, type Explained } from "@/problems/explain";
import { useProblems } from "@/problems/store";
import { track } from "@/pilot/store";
import CaseWorld from "@/components/Labs/CaseWorld";
import { canStage } from "@/labs/cases";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-64 rounded bg-surface" /> });
/** A binary search needs about 30 experiments at most here; more means it does not halve. */
const MAX_EXPERIMENTS = 60;
const CARDS = ["attraction", "displacement", "gravity", "kinetic-energy", "momentum", "orbital-speed", "projectile", "second-law", "velocity"];

// The line Python stopped on, highlighted in the editor.
const mark = StateEffect.define<number | null>();
const marked = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects)
      if (e.is(mark)) {
        if (e.value === null || e.value < 1 || e.value > tr.state.doc.lines) return Decoration.none;
        return Decoration.set([Decoration.line({ class: "cm-error-line" }).range(tr.state.doc.line(e.value).from)]);
      }
    return tr.docChanged ? Decoration.none : deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});
/**
 * Pasting already-indented lines onto an indented empty line would double the spaces. The pasted block keeps its own shape,
 * re-based on the spaces already before the cursor.
 */
const paste = EditorView.domEventHandlers({
  paste(event, view) {
    const text = event.clipboardData?.getData("text/plain");
    const { from } = view.state.selection.main;
    const line = view.state.doc.lineAt(from);
    const before = view.state.sliceDoc(line.from, from);
    if (!text || before.trim() || !/^[ \t]+\S/.test(text)) return false;
    const lines = text.replace(/\r/g, "").split("\n");
    const common = Math.min(...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length));
    const shaped = lines.map((l, i) => (i === 0 ? l.slice(common) : l.trim() ? before + l.slice(common) : l)).join("\n");
    view.dispatch(view.state.replaceSelection(shaped));
    event.preventDefault();
    return true;
  },
});
const EXTENSIONS = [python(), marked, paste, EditorView.theme({ ".cm-error-line": { backgroundColor: "rgba(200, 90, 60, 0.28)" } })];

interface CaseOutcome {
  test: TestCase;
  hidden: boolean;
  got?: Value | null;
  error?: string;
  line?: number;
  ok: boolean;
  calls?: number;
}
type Outcome = { kind: "run" | "submit"; cases: CaseOutcome[]; error?: string; line?: number; source: string; total: number };

const args = (t: TestCase) => t.args.map((a) => show(a)).join(", ");
/** The argument names of the signature, zipped with a test's numbers, for the world that plays it. */
const inputsOf = (p: Problem, t: TestCase) => {
  const names = /\((.*)\)/.exec(p.signature)?.[1].split(",").map((n) => n.trim()) ?? [];
  return Object.fromEntries(names.map((n, i) => [n, t.args[i]]).filter(([, v]) => typeof v === "number")) as Record<string, number>;
};
/** The starter with an empty indented line ready to type on, just above its return. */
function withGap(starter: string) {
  const lines = starter.split("\n");
  const at = lines.findIndex((l) => /^\s+return\b/.test(l));
  if (at < 0) return { text: starter, cursor: starter.length };
  const gap = /^\s*/.exec(lines[at])![0];
  lines.splice(at, 0, gap);
  const text = lines.join("\n");
  return { text, cursor: lines.slice(0, at).join("\n").length + 1 + gap.length };
}
const href = (q: Problem) => q.mission?.href ?? `/solve/${q.id}`;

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
  const start = useMemo(() => withGap(p.starter), [p.starter]);
  const [source, setSource] = useState(start.text);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [hints, setHints] = useState(0);
  const [pick, setPick] = useState(0);
  const view = useRef<EditorView | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const index = LISTED.indexOf(p);
  const next = (index >= 0 ? LISTED.slice(index + 1).find((q) => !solved(q.id)) : undefined) ?? LISTED.find((q) => q !== p && !solved(q.id));
  const allHints = [p.hint, ...(p.more ?? [])];

  // The saved draft, once the learner's own copy is read; and this problem becomes the one to continue.
  useEffect(() => {
    if (!ready || loaded) return;
    setSource(data.code[p.id] ?? start.text);
    setLoaded(true);
    // A fresh start puts the cursor on the empty indented line, ready to type.
    if (!data.code[p.id]) requestAnimationFrame(() => view.current?.dispatch({ selection: EditorSelection.cursor(Math.min(start.cursor, view.current.state.doc.length)) }));
    change((d) => ({ ...d, last: p.id }));
  }, [ready, loaded, data.code, p, change, start.text]);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => change((d) => ({ ...d, code: { ...d.code, [p.id]: source } })), 800);
    return () => clearTimeout(timer);
  }, [source, loaded, p.id, change]);

  const go = async (kind: "run" | "submit") => {
    setBusy(true);
    setHints(0);
    setPick(0);
    const cases: { test: TestCase; hidden: boolean }[] = [...p.examples.map((e) => ({ test: { args: e.args, object: e.object }, hidden: false })), ...(kind === "submit" ? p.tests.map((test) => ({ test, hidden: true })) : [])];
    const run = await runMission<{ results?: { result?: Value | null; error?: string; line?: number; calls?: unknown[] }[]; error?: string; line?: number; status?: string }>(
      source,
      p.fn,
      cases.map(({ test }) => ({ args: test.args, object: test.object })),
      MAX_EXPERIMENTS,
    );
    setBusy(false);
    if (run.status === "cancelled") return;
    const out: Outcome = {
      kind,
      source,
      total: cases.length,
      error: run.error,
      line: run.line,
      cases: (run.results ?? []).map((r, i) => ({ ...cases[i], got: r.result, error: r.error, line: r.line, calls: r.calls?.length, ok: !r.error && correct(p, r.result, cases[i].test) })),
    };
    setOutcome(out);
    const failed = out.cases.find((c) => !c.ok);
    view.current?.dispatch({ effects: mark.of(out.error ? explainError(source, out.error, out.line).line ?? null : failed?.error ? explainError(source, failed.error, failed.line).line ?? null : null) });
    requestAnimationFrame(() => result.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    track("code_executed", `problem-${p.id}-${kind}-${(data.code[p.id] ?? "").length}`);
    const all = !out.error && out.cases.length === cases.length && out.cases.every((c) => c.ok);
    if (kind === "submit" && all) {
      track("code_repaired", `problem-${p.id}`);
      change((d) => ({ ...d, solved: d.solved.includes(p.id) ? d.solved : [...d.solved, p.id] }));
    } else if (kind === "submit") track("incorrect_attempt", `problem-${p.id}`);
  };

  const failing = outcome?.cases.filter((c) => !c.ok) ?? [];
  const first = failing[Math.min(pick, failing.length - 1)];
  const passed = outcome && !outcome.error && outcome.cases.length === outcome.total && !failing.length;
  const stale = outcome && outcome.source !== source;
  const explained: Explained | null = outcome?.error ? explainError(outcome.source, outcome.error, outcome.line) : first?.error ? explainError(outcome!.source, first.error, first.line) : null;
  const stage = canStage(p.world);
  const card = p.lab && CARDS.includes(p.lab) ? `/labs/cards/${p.lab}.webp` : null;

  return (
    <LearnFrame title={p.title} path={[{ name: "Problems", href: "/problems" }]} compact>
      <Head>
        <title>{`${p.title} - PhyCode problems`}</title>
      </Head>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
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
          <details className="rounded bg-paper/60 p-4 text-base">
            <summary className="cursor-pointer font-semibold">Limits{p.edges ? ", edge cases" : ""}{p.complexity ? " and the idea behind it" : ""}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-6">
              {p.limits.map((l) => (
                <li key={l}>{l}</li>
              ))}
              {p.edges?.map((l) => (
                <li key={l}>Edge case: {l}</li>
              ))}
            </ul>
            {p.physics && <p className="mt-3"><strong>Physics.</strong> {p.physics}</p>}
            {p.algorithm && <p className="mt-2"><strong>Algorithm.</strong> {p.algorithm}</p>}
            {p.complexity && <p className="mt-2"><strong>Cost.</strong> {p.complexity} Passing the tests does not prove a method is fast; this is the cost of the method named.</p>}
          </details>
        </section>
        <section aria-label="Your code" className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <CodeMirror
            value={source}
            onChange={setSource}
            onCreateEditor={(v) => {
              view.current = v;
            }}
            theme={editorTheme}
            extensions={EXTENSIONS}
            minHeight="240px"
            style={{ fontSize: 17 }}
            aria-label="Python code"
            basicSetup={{ foldGutter: false, autocompletion: false }}
            indentWithTab
          />
          <p className="text-sm text-muted">Lines inside the function start with 4 spaces. Enter keeps the spaces, and Tab adds 4.</p>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={secondaryAction} disabled={busy} onClick={() => go("run")} data-testid="problem-run">
              {busy ? "Running…" : "Run the examples"}
            </button>
            <button type="button" className={primaryAction} disabled={busy} onClick={() => go("submit")} data-testid="problem-submit">
              Submit
            </button>
            <button type="button" className="underline decoration-action underline-offset-4" onClick={() => { setSource(start.text); setOutcome(null); view.current?.dispatch({ effects: mark.of(null) }); }}>
              Start again
            </button>
          </div>
          {!outcome && stage && (
            <div className="flex items-center gap-4 rounded border border-line p-3" data-testid="world-preview">
              {card && <img src={card} alt="" className="h-16 w-24 shrink-0 rounded object-cover" />}
              <p className="text-base">If a test fails, you can watch that exact test happen in 3D, with your answer beside the right one.</p>
            </div>
          )}
          <div aria-live="polite" data-testid="problem-result" ref={result} className="scroll-mt-24">
            {outcome && (
              <div className={`${PANEL} space-y-3`}>
                {stale && <p className="text-sm text-muted">This result is for the code before your last change.</p>}
                {outcome.error ? (
                  <ErrorNote explained={explained!} raw={outcome.error} />
                ) : passed ? (
                  <>
                    <p className="text-xl font-semibold text-link">
                      {outcome.kind === "submit" ? `Accepted: all ${outcome.total} tests pass.` : `The ${outcome.total} examples pass. Submit to run the ${p.tests.length} hidden tests too.`}
                    </p>
                    {outcome.kind === "submit" && (
                      <div className="flex flex-wrap gap-4">
                        {next ? (
                          <Link href={href(next)} className={primaryAction} data-testid="problem-next">
                            Next problem: {next.title}
                          </Link>
                        ) : (
                          <p>You have solved every problem on the list.</p>
                        )}
                        <Link href="/problems" className={TEXT_LINK}>All problems</Link>
                      </div>
                    )}
                  </>
                ) : (
                  first && (
                    <>
                      <p className="text-xl font-semibold" data-testid="problem-score">
                        {outcome.total - failing.length} of {outcome.total} tests pass.
                      </p>
                      {failing.length > 1 && (
                        <div role="group" aria-label="Failing tests" className="flex flex-wrap gap-2">
                          {failing.slice(0, 8).map((c, i) => (
                            <button key={i} type="button" aria-pressed={first === c} onClick={() => setPick(i)} className={`min-h-[36px] rounded-full border px-3 text-sm ${first === c ? "border-action text-link" : "border-line"}`}>
                              {c.hidden ? "Hidden" : "Example"} test {outcome.cases.indexOf(c) + 1}
                            </button>
                          ))}
                          {failing.length > 8 && <span className="self-center text-sm text-muted">and {failing.length - 8} more</span>}
                        </div>
                      )}
                      <p className="break-words font-mono text-base">
                        {p.fn}({args(first.test)}){first.test.object ? `  # ${first.hidden ? "hidden" : "sample"} density ${first.test.object}` : ""}
                      </p>
                      {first.error ? (
                        <ErrorNote explained={explained!} raw={first.error} />
                      ) : (
                        <>
                          <p>
                            Your function returned <span className="font-mono">{show(first.got)}</span>. Expected <span className="font-mono">{show(p.expected(first.test))}</span>
                            {p.id === "floating-fluid" ? " or a little above, within epsilon" : ""}.{first.calls ? ` It used ${first.calls} experiments.` : ""}
                          </p>
                          {(first.got === null || first.got === undefined) && <p>{NO_RETURN}</p>}
                        </>
                      )}
                      {!first.error && stage && typeof p.expected(first.test) === "number" ? (
                        <CaseWorld key={`${outcome.source.length}:${pick}`} world={p.world!} inputs={inputsOf(p, first.test)} answer={first.got} expected={p.expected(first.test) as number} />
                      ) : (
                        <p className="text-base text-muted">
                          {p.world || p.lab ? "This test cannot be played in 3D yet. " : "This problem has no 3D world yet. "}
                          {p.lab && (
                            <Link href={`/experiment/${p.lab}`} className="underline decoration-action underline-offset-4">Try the physics in the Laboratory</Link>
                          )}
                        </p>
                      )}
                      <div className="space-y-2" data-testid="problem-hints">
                        {allHints.slice(0, hints).map((h, i) => (
                          <p key={i} className="rounded bg-paper p-4" data-testid="problem-hint">
                            <span className="text-sm text-muted">Hint {i + 1} of {allHints.length}, written by hand:</span> {h}
                          </p>
                        ))}
                        {hints < allHints.length && (
                          <button type="button" className={secondaryAction} onClick={() => { setHints(hints + 1); track("hint_requested", `problem-${p.id}-${hints + 1}`); }}>
                            {hints ? "Another hint" : "Show a hint"}
                          </button>
                        )}
                      </div>
                    </>
                  )
                )}
              </div>
            )}
          </div>
          <p className="text-sm text-muted">Your code runs in this browser, in Python (Skulpt), with no server. Drafts are kept in this browser.</p>
          {next && !passed && (
            <p>
              <Link href={href(next)} className={TEXT_LINK}>Skip to the next problem: {next.title}</Link>
            </p>
          )}
        </section>
      </div>
    </LearnFrame>
  );
}

function ErrorNote({ explained, raw }: { explained: Explained; raw: string }) {
  return (
    <div data-testid="problem-error">
      <p className="text-lg font-semibold">{explained.say}</p>
      <p className="mt-1 break-words font-mono text-sm text-muted">Python said: {raw}</p>
    </div>
  );
}
