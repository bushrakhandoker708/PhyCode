import Head from "next/head";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { python } from "@codemirror/lang-python";
import { EditorView, Decoration } from "@codemirror/view";
import { StateEffect, StateField, EditorSelection } from "@codemirror/state";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import {
  primaryAction,
  secondaryAction,
} from "@/components/Feedback/StatusPanel";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import Navbar from "@/components/Navbar/Navbar";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { runMission } from "@/mission/run";
import {
  correct,
  LISTED,
  problem,
  show,
  type Problem,
  type TestCase,
  type Value,
} from "@/problems/catalog";
import { explainError, NO_RETURN, type Explained } from "@/problems/explain";
import { LEADS } from "@/problems/leads";
import { useProblems } from "@/problems/store";
import { track } from "@/pilot/store";
import CaseWorld from "@/components/Labs/CaseWorld";
import { canStage } from "@/labs/cases";
import Seeds from "@/components/Problems/Seeds";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), {
  ssr: false,
  loading: () => <div className="h-full bg-paper" />,
});
/** A binary search needs about 30 experiments at most here; more means it does not halve. */
const MAX_EXPERIMENTS = 60;

// The line Python stopped on, highlighted in the editor.
const mark = StateEffect.define<number | null>();
const marked = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    for (const e of tr.effects)
      if (e.is(mark)) {
        if (e.value === null || e.value < 1 || e.value > tr.state.doc.lines)
          return Decoration.none;
        return Decoration.set([
          Decoration.line({ class: "cm-error-line" }).range(
            tr.state.doc.line(e.value).from,
          ),
        ]);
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
    const common = Math.min(
      ...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)![0].length),
    );
    view.dispatch(
      view.state.replaceSelection(
        lines
          .map((l, i) =>
            i === 0 ? l.slice(common) : l.trim() ? before + l.slice(common) : l,
          )
          .join("\n"),
      ),
    );
    event.preventDefault();
    return true;
  },
});
const EXTENSIONS = [
  python(),
  marked,
  paste,
  EditorView.theme({
    "&": { height: "100%" },
    ".cm-scroller": { overflow: "auto" },
    ".cm-error-line": { backgroundColor: "rgba(200, 90, 60, 0.3)" },
  }),
];

interface CaseOutcome {
  test: TestCase;
  hidden: boolean;
  got?: Value | null;
  error?: string;
  line?: number;
  ok: boolean;
  calls?: number;
}
type Outcome = {
  kind: "run" | "submit";
  cases: CaseOutcome[];
  error?: string;
  line?: number;
  source: string;
  total: number;
  win?: { tries: number; first: boolean; fixedError: boolean; seed: number };
};

const args = (t: TestCase) => t.args.map((a) => show(a)).join(", ");
/** The argument names of the signature, zipped with a test's numbers, for the world that plays it. */
const inputsOf = (p: Problem, t: TestCase) => {
  const names =
    /\((.*)\)/
      .exec(p.signature)?.[1]
      .split(",")
      .map((n) => n.trim()) ?? [];
  return Object.fromEntries(
    names
      .map((n, i) => [n, t.args[i]])
      .filter(([, v]) => typeof v === "number"),
  ) as Record<string, number>;
};
/** The starter with an empty indented line ready to type on, just above its return. */
function withGap(starter: string) {
  const lines = starter.split("\n");
  const at = lines.findIndex((l) => /^\s+return\b/.test(l));
  if (at < 0) return { text: starter, cursor: starter.length };
  const gap = /^\s*/.exec(lines[at])![0];
  lines.splice(at, 0, gap);
  return {
    text: lines.join("\n"),
    cursor: lines.slice(0, at).join("\n").length + 1 + gap.length,
  };
}
const href = (q: Problem) => q.mission?.href ?? `/solve/${q.id}`;
const TAB = "min-h-[44px] border-b-2 px-4 font-semibold";
const tabClass = (on: boolean) =>
  `${TAB} ${on ? "border-action text-link" : "border-transparent text-ink/80 hover:text-link"}`;

export default function SolvePage() {
  const router = useRouter();
  const p = router.isReady ? problem(String(router.query.id)) : undefined;
  if (router.isReady && (!p || p.mission))
    return (
      <LearnFrame title="Problem not found">
        <p className="text-lg">
          {p?.mission ? (
            <Link href={p.mission.href} className={TEXT_LINK}>
              This problem is part of a mission. Open it there.
            </Link>
          ) : (
            <Link href="/problems" className={TEXT_LINK}>
              See all problems
            </Link>
          )}
        </p>
      </LearnFrame>
    );
  if (!p) return null;
  return <Solve key={p.id} p={p} />;
}

/** Wide screens get the two-pane workspace; narrow ones one pane at a time. Only one is drawn, so there is one editor. */
function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

type Left = "problem" | "hints" | "solution";
type Bottom = "tests" | "result" | "world";
type Phone = "problem" | "code" | "result";

function Solve({ p }: { p: Problem }) {
  const { data, change, ready, solved } = useProblems();
  const start = useMemo(() => withGap(p.starter), [p.starter]);
  const [source, setSource] = useState(start.text);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [hints, setHints] = useState(0);
  const [pick, setPick] = useState(0);
  const [left, setLeft] = useState<Left>("problem");
  const [bottom, setBottom] = useState<Bottom>("tests");
  const [phone, setPhone] = useState<Phone>("problem");
  const [big, setBig] = useState(false);
  const [askSolution, setAskSolution] = useState(false);
  const [copied, setCopied] = useState(false);
  const view = useRef<EditorView | null>(null);
  const wide = useWide();
  const index = LISTED.indexOf(p);
  const prev = index > 0 ? LISTED[index - 1] : undefined;
  const after =
    index >= 0 && index + 1 < LISTED.length ? LISTED[index + 1] : undefined;
  const next =
    (index >= 0
      ? LISTED.slice(index + 1).find((q) => !solved(q.id))
      : undefined) ?? LISTED.find((q) => q !== p && !solved(q.id));
  const allHints = [p.hint, ...(p.more ?? [])];
  const isSolved = ready && solved(p.id);

  // The saved draft, once the learner's own copy is read; and this problem becomes the one to continue.
  useEffect(() => {
    if (!ready || loaded) return;
    setSource(data.code[p.id] ?? start.text);
    setLoaded(true);
    change((d) => ({ ...d, last: p.id }));
    if (!data.code[p.id])
      requestAnimationFrame(() =>
        view.current?.dispatch({
          selection: EditorSelection.cursor(
            Math.min(start.cursor, view.current.state.doc.length),
          ),
        }),
      );
  }, [ready, loaded, data.code, p, change, start]);
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(
      () => change((d) => ({ ...d, code: { ...d.code, [p.id]: source } })),
      800,
    );
    return () => clearTimeout(timer);
  }, [source, loaded, p.id, change]);
  useEffect(() => {
    if (!big) return;
    const leave = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", leave);
    return () => window.removeEventListener("keydown", leave);
  }, [big]);

  const go = async (kind: "run" | "submit") => {
    setBusy(kind);
    setPick(0);
    const cases: { test: TestCase; hidden: boolean }[] = [
      ...p.examples.map((e) => ({
        test: { args: e.args, object: e.object },
        hidden: false,
      })),
      ...(kind === "submit"
        ? p.tests.map((test) => ({ test, hidden: true }))
        : []),
    ];
    const run = await runMission<{
      results?: {
        result?: Value | null;
        error?: string;
        line?: number;
        calls?: unknown[];
      }[];
      error?: string;
      line?: number;
      status?: string;
    }>(
      source,
      p.fn,
      cases.map(({ test }) => ({ args: test.args, object: test.object })),
      MAX_EXPERIMENTS,
    );
    setBusy(null);
    if (run.status === "cancelled") return;
    const out: Outcome = {
      kind,
      source,
      total: cases.length,
      error: run.error,
      line: run.line,
      cases: (run.results ?? []).map((r, i) => ({
        ...cases[i],
        got: r.result,
        error: r.error,
        line: r.line,
        calls: r.calls?.length,
        ok: !r.error && correct(p, r.result, cases[i].test),
      })),
    };
    const failed = out.cases.find((c) => !c.ok);
    const all = !out.error && out.cases.length === cases.length && !failed;
    const tries = (data.tries?.[p.id] ?? 0) + (kind === "submit" ? 1 : 0);
    if (kind === "submit" && all) {
      const already = data.solved.includes(p.id);
      const seed = LISTED.findIndex((q) => q.id === p.id);
      out.win = {
        tries: data.solvedOn?.[p.id] ?? tries,
        first: (data.solvedOn?.[p.id] ?? tries) === 1,
        fixedError: Boolean(
          outcome?.error || outcome?.cases.some((c) => c.error),
        ),
        seed: already ? -1 : seed,
      };
      change((d) => ({
        ...d,
        solved: d.solved.includes(p.id) ? d.solved : [...d.solved, p.id],
        tries: { ...d.tries, [p.id]: tries },
        solvedOn: { ...d.solvedOn, [p.id]: d.solvedOn?.[p.id] ?? tries },
      }));
      track("code_repaired", `problem-${p.id}`);
    } else if (kind === "submit") {
      change((d) => ({ ...d, tries: { ...d.tries, [p.id]: tries } }));
      track("incorrect_attempt", `problem-${p.id}-${tries}`);
    }
    track("code_executed", `problem-${p.id}-${kind}-${tries}`);
    setOutcome(out);
    setBottom("result");
    setPhone("result");
    view.current?.dispatch({
      effects: mark.of(
        out.error
          ? (explainError(source, out.error, out.line).line ?? null)
          : failed?.error
            ? (explainError(source, failed.error, failed.line).line ?? null)
            : null,
      ),
    });
  };

  const failing = outcome?.cases.filter((c) => !c.ok) ?? [];
  const first = failing[Math.min(pick, failing.length - 1)];
  const passed = Boolean(
    outcome &&
    !outcome.error &&
    outcome.cases.length === outcome.total &&
    !failing.length,
  );
  const stale = Boolean(outcome && outcome.source !== source);
  const explained: Explained | null = outcome?.error
    ? explainError(outcome.source, outcome.error, outcome.line)
    : first?.error
      ? explainError(outcome!.source, first.error, first.line)
      : null;
  const stage = canStage(p.world);
  // What the 3D tab plays: the failed case after a failure, otherwise the first example with the right answer.
  const example = {
    args: p.examples[0].args,
    object: p.examples[0].object,
  } as TestCase;
  const failedCase =
    first && !first.error && typeof p.expected(first.test) === "number"
      ? first
      : null;
  const scene = failedCase
    ? { test: failedCase.test, answer: failedCase.got, mine: true }
    : { test: example, answer: p.expected(example), mine: false };
  // One yellow button at a time: Submit, then Watch after a failure, then Next after a win.
  const yellow: "submit" | "watch" | "next" =
    passed && outcome?.kind === "submit"
      ? "next"
      : failedCase && stage
        ? "watch"
        : "submit";
  const seedsLit = LISTED.map((q) => ready && solved(q.id));
  const solvedCount = seedsLit.filter(Boolean).length;

  const runBar = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={`${secondaryAction} !min-h-[44px] !px-4`}
        disabled={Boolean(busy)}
        onClick={() => go("run")}
        data-testid="problem-run"
      >
        {busy === "run" ? "Running…" : "Run"}
      </button>
      <button
        type="button"
        className={`${yellow === "submit" ? primaryAction : secondaryAction} !min-h-[44px] !px-5`}
        disabled={Boolean(busy)}
        onClick={() => go("submit")}
        data-testid="problem-submit"
      >
        {busy === "submit" ? "Checking…" : "Submit"}
      </button>
    </div>
  );

  const problemPane = (
    <div className="space-y-4 text-lg">
      <p className="text-xl">{p.situation}</p>
      {p.statement.map((s) => (
        <p key={s}>{s}</p>
      ))}
      <p>
        Write{" "}
        <code className="rounded bg-paper px-1.5 font-mono">{p.signature}</code>
        .
      </p>
      {p.examples.map((e, i) => (
        <div key={i} className="rounded bg-paper p-4 text-base">
          <p className="font-semibold">Example {i + 1}</p>
          <p className="mt-1 break-words font-mono">
            {p.fn}({args({ args: e.args })})
            {e.object ? `  # sample density ${e.object}` : ""}
          </p>
          <p className="font-mono text-link">→ {e.out}</p>
          <p className="mt-1 text-ink/85">{e.why}</p>
        </div>
      ))}
      <h2 className="pt-2 text-2xl">Limits</h2>
      <ul className="list-disc space-y-1 pl-6 text-base">
        {p.limits.map((l) => (
          <li key={l}>{l}</li>
        ))}
        {p.edges?.map((l) => (
          <li key={l}>Edge case: {l}</li>
        ))}
      </ul>
      {(p.physics || p.lab) && (
        <div className="space-y-2 text-base">
          {p.physics && (
            <p>
              <strong>Physics.</strong> {p.physics}
            </p>
          )}
          {p.lab && (
            <p>
              <Link
                href={`/experiment/${p.lab}`}
                className="font-semibold underline decoration-action underline-offset-4 hover:text-link"
              >
                Try this physics in the Laboratory
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  );

  const hintsPane = (
    <div className="space-y-3 text-lg" data-testid="problem-hints">
      <p className="text-base text-muted">
        Written by hand. Each one gives away a little more.
      </p>
      {allHints.slice(0, hints).map((h, i) => (
        <p key={i} className="rounded bg-paper p-4" data-testid="problem-hint">
          <span className="block text-sm font-semibold text-link">
            Hint {i + 1} of {allHints.length}
          </span>
          {h}
        </p>
      ))}
      {hints < allHints.length ? (
        <button
          type="button"
          className={secondaryAction}
          onClick={() => {
            setHints(hints + 1);
            track("hint_requested", `problem-${p.id}-${hints + 1}`);
          }}
        >
          {hints ? "Show the next hint" : "Show the first hint"}
        </button>
      ) : (
        p.algorithm && (
          <p className="text-base">
            <strong>The idea.</strong> {p.algorithm} {p.complexity}
          </p>
        )
      )}
    </div>
  );

  const solutionPane = (
    <div className="space-y-3 text-lg">
      {isSolved || askSolution ? (
        <>
          <p className="text-base">
            {isSolved
              ? "One correct solution. Yours may differ and still be right."
              : "One correct solution. You can still write your own."}
          </p>
          <pre className="overflow-x-auto rounded bg-paper p-4 font-mono text-base">
            {p.solution}
          </pre>
          {p.complexity && (
            <p className="text-base">
              <strong>Cost.</strong> {p.complexity} Passing the tests does not
              prove a method is fast; this is the cost of the method shown.
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            The solution is here when you want it. Seeing it first takes away
            the moment you find it yourself.
          </p>
          <button
            type="button"
            className={secondaryAction}
            onClick={() => setAskSolution(true)}
          >
            Show the solution anyway
          </button>
        </>
      )}
    </div>
  );

  const testsPane = (
    <div className="space-y-3">
      {p.examples.map((e, i) => (
        <div key={i} className="rounded bg-paper p-3 font-mono text-base">
          <p className="font-sans font-semibold">Case {i + 1}</p>
          <p className="break-words">
            {p.fn}({args({ args: e.args })})
          </p>
          <p className="text-link">Expected: {e.out}</p>
        </div>
      ))}
      <p className="text-base">
        Submit also runs {p.tests.length} hidden tests, including edge cases.
      </p>
    </div>
  );

  const resultPane = !outcome ? (
    <p className="text-lg">
      Press Run to try the {p.examples.length} cases, or Submit to run every
      test.
    </p>
  ) : (
    <div className="space-y-3" data-testid="problem-result-body">
      {stale && (
        <p className="text-base text-muted">
          This result is for your code before the last change.
        </p>
      )}
      {outcome.error ? (
        <ErrorNote explained={explained!} raw={outcome.error} />
      ) : passed ? (
        outcome.kind === "submit" && outcome.win ? (
          <Win
            p={p}
            win={outcome.win}
            seeds={seedsLit}
            count={solvedCount}
            next={next}
            stage={stage}
            copied={copied}
            onWatch={() => setBottom("world")}
            onShare={async () => {
              const url = `${location.origin}/solve/${p.id}`;
              try {
                if (navigator.share)
                  await navigator.share({
                    title: `PhyCode: ${p.title}`,
                    text: `Can you solve "${p.title}" on PhyCode?`,
                    url,
                  });
                else {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                }
              } catch {}
            }}
          />
        ) : (
          <p className="text-xl font-semibold text-link">
            Both cases pass. Submit to run the {p.tests.length} hidden tests
            too.
          </p>
        )
      ) : (
        first && (
          <>
            <p className="text-xl font-semibold" data-testid="problem-score">
              {outcome.total - failing.length} of {outcome.total} tests pass.
            </p>
            {failing.length > 1 && (
              <div
                role="group"
                aria-label="Failing tests"
                className="flex flex-wrap gap-2"
              >
                {failing.slice(0, 8).map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={first === c}
                    onClick={() => setPick(i)}
                    className={`min-h-[44px] rounded-full border px-3 text-base ${first === c ? "border-action text-link" : "border-line"}`}
                  >
                    {c.hidden ? "Hidden" : "Example"} test{" "}
                    {outcome.cases.indexOf(c) + 1}
                  </button>
                ))}
                {failing.length > 8 && (
                  <span className="self-center text-base text-muted">
                    and {failing.length - 8} more
                  </span>
                )}
              </div>
            )}
            <p className="break-words font-mono text-base">
              {p.fn}({args(first.test)})
              {first.test.object
                ? `  # ${first.hidden ? "hidden" : "sample"} density ${first.test.object}`
                : ""}
            </p>
            {first.error ? (
              <ErrorNote explained={explained!} raw={first.error} />
            ) : (
              <>
                <p className="text-lg">
                  Your function returned{" "}
                  <span className="font-mono">{show(first.got)}</span>. Expected{" "}
                  <span className="font-mono">
                    {show(p.expected(first.test))}
                  </span>
                  {p.id === "floating-fluid"
                    ? " or a little above, within epsilon"
                    : ""}
                  .{first.calls ? ` It used ${first.calls} experiments.` : ""}
                </p>
                {(first.got === null || first.got === undefined) && (
                  <p className="text-lg">{NO_RETURN}</p>
                )}
              </>
            )}
            <div className="flex flex-wrap gap-3">
              {yellow === "watch" && (
                <button
                  type="button"
                  className={primaryAction}
                  onClick={() => setBottom("world")}
                  data-testid="problem-watch"
                >
                  Watch this test happen
                </button>
              )}
              {hints < allHints.length && (
                <button
                  type="button"
                  className={secondaryAction}
                  onClick={() => {
                    setLeft("hints");
                    setPhone("problem");
                    setHints(Math.max(1, hints));
                  }}
                >
                  {hints ? "See your hints" : "Get a hint"}
                </button>
              )}
            </div>
          </>
        )
      )}
    </div>
  );

  const worldPane = stage ? (
    <div
      className={
        big ? "fixed inset-0 z-50 overflow-auto bg-surface p-4 sm:p-8" : ""
      }
      data-testid="problem-world"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg">
          {scene.mine ? (
            <>
              The failed test{" "}
              <span className="font-mono">
                {p.fn}({args(scene.test)})
              </span>
              , with your answer beside the right one.
            </>
          ) : passed ? (
            <>Your code works. Here is Example 1 with the right answer.</>
          ) : (
            <>
              Example 1 with the right answer. After a failed test, the failed
              case plays here.
            </>
          )}
        </p>
        <button
          type="button"
          className={`${secondaryAction} !min-h-[44px]`}
          onClick={() => setBig(!big)}
          aria-pressed={big}
        >
          {big ? (
            <Minimize2 size={18} aria-hidden="true" />
          ) : (
            <Maximize2 size={18} aria-hidden="true" />
          )}{" "}
          {big ? "Smaller" : "Full size"}
        </button>
      </div>
      <CaseWorld
        key={JSON.stringify([scene.test.args, String(scene.answer)])}
        world={p.world!}
        inputs={inputsOf(p, scene.test)}
        answer={scene.answer}
        expected={p.expected(scene.test) as number}
      />
    </div>
  ) : (
    <div className="space-y-3 text-lg">
      <p>
        This problem has no 3D world yet, so its tests are shown as numbers
        only.
      </p>
      {p.lab && (
        <Link href={`/experiment/${p.lab}`} className={secondaryAction}>
          Try the physics in the Laboratory
        </Link>
      )}
    </div>
  );

  const leftTabs = (
    <div
      role="tablist"
      aria-label="About the problem"
      className="flex shrink-0 gap-1 border-b border-line px-2"
    >
      {(["problem", "hints", "solution"] as Left[]).map((t) => (
        <button
          key={t}
          role="tab"
          type="button"
          aria-selected={left === t}
          className={tabClass(left === t)}
          onClick={() => setLeft(t)}
        >
          {t === "problem" ? "Problem" : t === "hints" ? "Hints" : "Solution"}
        </button>
      ))}
    </div>
  );
  const bottomTabs = (
    <div
      role="tablist"
      aria-label="Tests and results"
      className="flex shrink-0 gap-1 border-b border-line px-2"
    >
      {(["tests", "result", "world"] as Bottom[]).map((t) => (
        <button
          key={t}
          role="tab"
          type="button"
          aria-selected={bottom === t}
          className={tabClass(bottom === t)}
          onClick={() => setBottom(t)}
          data-testid={`tab-${t}`}
        >
          {t === "tests"
            ? "Tests"
            : t === "result"
              ? "Result"
              : stage
                ? "▶ 3D"
                : "3D"}
        </button>
      ))}
    </div>
  );
  const editor = (
    <CodeMirror
      value={source}
      onChange={setSource}
      onCreateEditor={(v) => {
        view.current = v;
      }}
      theme={editorTheme}
      extensions={EXTENSIONS}
      height="100%"
      className="h-full"
      style={{ fontSize: 17, height: "100%" }}
      aria-label="Python code"
      basicSetup={{ foldGutter: false, autocompletion: false }}
      indentWithTab
    />
  );
  const leftBody =
    left === "problem"
      ? problemPane
      : left === "hints"
        ? hintsPane
        : solutionPane;
  const bottomBody =
    bottom === "tests"
      ? testsPane
      : bottom === "result"
        ? resultPane
        : worldPane;

  return (
    <div className="learn flex h-[100dvh] flex-col overflow-clip text-ink">
      <Head>
        <title>{`${p.title} - PhyCode problems`}</title>
      </Head>
      <div className="around shrink-0">
        <Navbar />
      </div>
      <header className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-1.5 sm:px-5">
        <Link
          href="/problems"
          className="inline-flex min-h-[44px] items-center gap-1 font-semibold hover:text-link"
        >
          <ChevronLeft size={18} aria-hidden="true" /> Problems
        </Link>
        <h1
          className="order-last min-w-0 basis-full truncate font-heading text-xl lg:order-none lg:basis-0 lg:flex-1 lg:text-2xl"
          title={p.title}
        >
          {p.title}
        </h1>
        <span className="text-base text-muted">
          {p.difficulty} · {p.idea}
          {isSolved && <span className="text-link"> · Solved</span>}
        </span>
        <span className="flex items-center">
          {prev ? (
            <Link
              href={href(prev)}
              className="inline-flex h-11 w-11 items-center justify-center rounded hover:text-link"
              aria-label={`Previous problem: ${prev.title}`}
            >
              <ChevronLeft aria-hidden="true" />
            </Link>
          ) : (
            <span className="h-11 w-11" />
          )}
          {after && (
            <Link
              href={href(after)}
              className="inline-flex h-11 w-11 items-center justify-center rounded hover:text-link"
              aria-label={`Next problem: ${after.title}`}
            >
              <ChevronRight aria-hidden="true" />
            </Link>
          )}
        </span>
        {wide && runBar}
      </header>

      {/* Wide screens: problem on the left, code above results on the right, each pane scrolling by itself. */}
      {wide ? (
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <section
            aria-label="The problem"
            className="flex min-h-0 flex-col border-r border-line"
          >
            {leftTabs}
            <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-24">{leftBody}</div>
          </section>
          <section
            aria-label="Your code and its results"
            className="grid min-h-0 grid-rows-[minmax(0,1fr)_minmax(0,1fr)]"
          >
            <div className="min-h-0 overflow-hidden border-b border-line">
              {editor}
            </div>
            <div
              className="flex min-h-0 flex-col"
              aria-live="polite"
              data-testid="problem-result"
            >
              {bottomTabs}
              <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-24">
                {bottomBody}
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* Phones: one pane at a time, Run and Submit fixed at the bottom. */
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            role="tablist"
            aria-label="Problem, code or result"
            className="flex shrink-0 gap-1 border-b border-line px-2"
          >
            {(["problem", "code", "result"] as Phone[]).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={phone === t}
                className={tabClass(phone === t)}
                onClick={() => setPhone(t)}
              >
                {t === "problem" ? "Problem" : t === "code" ? "Code" : "Result"}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {phone === "problem" && (
              <>
                {leftTabs}
                <div className="p-4">{leftBody}</div>
              </>
            )}
            {phone === "code" && <div className="h-full">{editor}</div>}
            {phone === "result" && (
              <div aria-live="polite">
                {bottomTabs}
                <div className="p-4">{bottomBody}</div>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-surface py-2 pl-3 pr-20">
            {runBar}
          </div>
        </div>
      )}
    </div>
  );
}

function Win({
  p,
  win,
  seeds,
  count,
  next,
  stage,
  copied,
  onWatch,
  onShare,
}: {
  p: Problem;
  win: NonNullable<Outcome["win"]>;
  seeds: boolean[];
  count: number;
  next?: Problem;
  stage: boolean;
  copied: boolean;
  onWatch: () => void;
  onShare: () => void;
}) {
  const line = win.first
    ? "Solved on the first try."
    : win.fixedError
      ? `You fixed the Python error and solved it on try ${win.tries}.`
      : `Solved on try ${win.tries}, after ${win.tries - 1} that did not pass.`;
  return (
    <div
      className="grid items-center gap-4 sm:grid-cols-[auto_1fr]"
      data-testid="problem-win"
    >
      <Seeds
        lit={seeds}
        fresh={win.seed >= 0 ? win.seed : undefined}
        size={104}
      />
      <div className="space-y-2">
        <p className="text-2xl font-semibold text-link">
          Accepted: every test passes.
        </p>
        <p className="text-lg">
          {line}{" "}
          {win.seed >= 0
            ? `A new seed on your sunflower: ${count} of ${seeds.length}.`
            : `Your sunflower has ${count} of ${seeds.length} seeds.`}
        </p>
        {LEADS[p.id] && <p className="text-lg text-ink/90">{LEADS[p.id]}</p>}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {next ? (
            <Link
              href={next.mission?.href ?? `/solve/${next.id}`}
              className={primaryAction}
              data-testid="problem-next"
            >
              Next problem: {next.title}
            </Link>
          ) : (
            <Link href="/problems" className={primaryAction}>
              See your sunflower
            </Link>
          )}
          {stage && (
            <button type="button" className={secondaryAction} onClick={onWatch}>
              Watch your code work
            </button>
          )}
          <button
            type="button"
            className="min-h-[44px] underline decoration-action underline-offset-4"
            onClick={onShare}
          >
            {copied ? "Link copied" : "Share this problem"}
          </button>
        </div>
      </div>
    </div>
  );
}

function ErrorNote({ explained, raw }: { explained: Explained; raw: string }) {
  return (
    <div data-testid="problem-error">
      <p className="text-lg font-semibold">{explained.say}</p>
      <p className="mt-1 break-words font-mono text-sm text-muted">
        Python said: {raw}
      </p>
    </div>
  );
}
