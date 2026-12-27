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
import BreakIt from "@/components/Problems/BreakIt";
import Counterfactual from "@/components/Problems/Counterfactual";
import Detective from "@/components/Problems/Detective";
import NewQuestion from "@/components/Problems/NewQuestion";
import { canDetect, type Finding } from "@/problems/detective";
import BrakeTrace from "@/components/Problems/BrakeTrace";
import JourneyBar from "@/components/Problems/JourneyBar";
import ExplainerSlot from "@/components/Explainers/Slot";
import { journeyNext } from "@/problems/journey";
import DemoBar from "@/components/Problems/DemoBar";
import EnergyWorlds from "@/components/Problems/EnergyWorlds";
import { DEMOS, isDemo, type DemoId } from "@/problems/demo";
import { canBreak } from "@/problems/breaker";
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
import {
  inputsOf,
  passedAlone,
  recommend,
  recordOf,
  remembers,
  type CodeMistake,
  type Recommendation,
} from "@/problems/mistakes";
import { LEADS } from "@/problems/leads";
import { useProblems } from "@/problems/store";
import { usePhi, usePhiContext } from "@/components/Phi/PhiProvider";
import { reviewed, useDiscoveries } from "@/learn/discoveries";
import { track as trackEvent } from "@/pilot/store";
import CaseWorld from "@/components/Labs/CaseWorld";
import { canStage } from "@/labs/cases";
import Seeds, { type SeedKind } from "@/components/Problems/Seeds";
import { brakeRun } from "@/labs/brake";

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
  win?: {
    tries: number;
    first: boolean;
    fixedError: boolean;
    seed: number;
    alone: boolean;
    /** The first problem this learner ever got right after getting it wrong, as their own record shows. */
    firstRepair: boolean;
  };
};

/** A long list is shown by its ends and how many values are left out, so a big hidden test cannot flood the page. */
const brief = (a: unknown): string =>
  Array.isArray(a) && a.length > 16
    ? `[${a.slice(0, 6).map((x) => brief(x)).join(", ")}, … ${(a.length - 9).toLocaleString("en-GB")} more …, ${a.slice(-3).map((x) => brief(x)).join(", ")}]`
    : Array.isArray(a)
      ? `[${a.map((x) => brief(x)).join(", ")}]`
      : show(a);
const args = (t: TestCase) => t.args.map((a) => brief(a)).join(", ");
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
  // ?fresh=1 starts from the empty starter, for a review of a follow-up already solved once.
  return <Solve key={p.id} p={p} fresh={router.query.fresh === "1"} journey={router.query.journey === "try"} demo={router.query.journey === "demo" && isDemo(p.id) ? p.id : undefined} />;
}

/** Wide screens get the two-pane workspace; narrow ones one pane at a time. Only one is drawn, so there is one editor. */
function useWide() {
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

/** The learner's own pane sizes, in percent, kept in this browser. */
function useSplit() {
  const [split, set] = useState({ left: 42, top: 45 });
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("phycode-solve-split") ?? "null",
      );
      if (
        saved &&
        typeof saved.left === "number" &&
        typeof saved.top === "number"
      )
        set(saved);
    } catch {}
  }, []);
  // Saved only when the learner moves a border, so a first visit writes nothing.
  const setSplit = (
    change: (v: { left: number; top: number }) => { left: number; top: number },
  ) =>
    set((v) => {
      const next = change(v);
      localStorage.setItem("phycode-solve-split", JSON.stringify(next));
      return next;
    });
  return [split, setSplit] as const;
}

/** A pane border that can be dragged, or moved with the arrow keys. */
function Divider({
  axis,
  value,
  min,
  max,
  label,
  onChange,
}: {
  axis: "x" | "y";
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (v: number) => void;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v)));
  const drag = (event: React.PointerEvent<HTMLDivElement>) => {
    const parent = event.currentTarget.parentElement!.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) =>
      onChange(
        clamp(
          axis === "x"
            ? ((e.clientX - parent.left) / parent.width) * 100
            : ((e.clientY - parent.top) / parent.height) * 100,
        ),
      );
    const up = () => (
      window.removeEventListener("pointermove", move),
      window.removeEventListener("pointerup", up)
    );
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-label={label}
      onPointerDown={drag}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 3;
        if (e.key === (axis === "x" ? "ArrowLeft" : "ArrowUp"))
          onChange(clamp(value - step));
        else if (e.key === (axis === "x" ? "ArrowRight" : "ArrowDown"))
          onChange(clamp(value + step));
        else return;
        e.preventDefault();
      }}
      className={`group flex touch-none items-center justify-center bg-line/40 hover:bg-action/40 focus-visible:bg-action/60 focus-visible:outline-none ${axis === "x" ? "cursor-col-resize" : "cursor-row-resize"}`}
      data-testid={`divider-${axis}`}
    >
      <span
        className={`rounded-full bg-muted/70 group-hover:bg-action ${axis === "x" ? "h-10 w-1" : "h-1 w-10"}`}
      />
    </div>
  );
}

type Left = "problem" | "hints" | "solution";
type Bottom = "tests" | "result" | "world";
type Phone = "problem" | "code" | "result" | "replay";

function Solve({ p, fresh, journey, demo: tour }: { p: Problem; fresh: boolean; journey: boolean; demo?: DemoId }) {
  const demo = Boolean(tour);
  const store = useProblems();
  const { data, ready, solved } = store;
  // The 90-second tour writes nothing: no draft, no tries, no mistake, no seed and no pilot events.
  const change = useMemo<typeof store.change>(() => (demo ? () => {} : store.change), [demo, store.change]);
  const track: typeof trackEvent = demo ? () => {} : trackEvent;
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
  /** Submissions and help on this visit only: a follow-up keeps its hints closed until the first try. */
  const [visitTries, setVisitTries] = useState(0);
  const [usedHelp, setUsedHelp] = useState(false);
  const discoveries = useDiscoveries();
  /** The test that failed in the last wrong run with a number to show, kept so the repair can replay it. */
  const [wasFailing, setWasFailing] = useState<TestCase | null>(null);
  const closedHelp = Boolean(p.followUpOf) && visitTries === 0;
  const [copied, setCopied] = useState(false);
  /** The learner asked to watch, so the replay starts without a second press. */
  const [autoPlay, setAutoPlay] = useState(false);
  /** A case found by "Try to break my solution", replayed in the 3D world with the learner's own answer. */
  const [brokenCase, setBrokenCase] = useState<{ test: TestCase; answer: number; source: string } | null>(null);
  const view = useRef<EditorView | null>(null);
  const wide = useWide();
  const [split, setSplit] = useSplit();
  const phi = usePhi();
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
    setSource(tour ? DEMOS[tour].wrong : fresh ? start.text : (data.code[p.id] ?? start.text));
    setLoaded(true);
    change((d) => ({ ...d, last: p.id }));
    if (fresh || !data.code[p.id])
      requestAnimationFrame(() =>
        view.current?.dispatch({
          selection: EditorSelection.cursor(
            Math.min(start.cursor, view.current.state.doc.length),
          ),
        }),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, loaded, data.code, p, start, fresh, demo]);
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
    setAutoPlay(false);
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
    if (kind === "submit") setVisitTries((n) => n + 1);
    const now = Date.now();
    // The Mistake Laboratory remembers the first wrong submission of a problem that has a follow-up.
    if (
      kind === "submit" &&
      !all &&
      remembers(p) &&
      !data.solved.includes(p.id) &&
      !data.mistakes?.[p.id]
    ) {
      const wrong = out.cases.filter((c) => !c.ok);
      const errorText = out.error ?? wrong.find((c) => c.error)?.error;
      const errorLine = out.error ? out.line : wrong.find((c) => c.error)?.line;
      const story =
        wrong[0] && !wrong[0].error
          ? brakeStory(p, wrong[0].test, wrong[0].got)
          : null;
      const record = recordOf(p, wrong, p.expected, {
        at: now,
        story: story ? story.head.join(" ") : undefined,
        error: errorText
          ? explainError(source, errorText, errorLine).say
          : undefined,
        constant: ignoresInputs(source, p),
      });
      change((d) => ({
        ...d,
        mistakes: { ...d.mistakes, [p.id]: { ...record, first: source } },
      }));
    }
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
        firstRepair:
          !already &&
          tries > 1 &&
          !Object.entries(data.solvedOn ?? {}).some(([id, n]) => id !== p.id && n > 1),
        // On your own only when the record shows no hint and no solution opened before the first solve.
        // A follow-up is judged on this visit alone, since it can be tried again from an empty start.
        alone: p.followUpOf
          ? !usedHelp
          : (data.alone?.[p.id] ?? !data.helped?.[p.id]),
      };
      change((d) => ({
        ...d,
        solved: d.solved.includes(p.id) ? d.solved : [...d.solved, p.id],
        tries: { ...d.tries, [p.id]: tries },
        solvedOn: { ...d.solvedOn, [p.id]: d.solvedOn?.[p.id] ?? tries },
        alone: { ...d.alone, [p.id]: d.alone?.[p.id] ?? !d.helped?.[p.id] },
      }));
      track("code_repaired", `problem-${p.id}`);
      // A follow-up of an investigation that is due counts as one review; alone only if no help was opened on this visit.
      reviewed(discoveries.owner, p.id, !usedHelp, now);
      change((d) => {
        const mistakes = { ...d.mistakes };
        const own = mistakes[p.id];
        if (own && !own.repairedAt)
          mistakes[p.id] = {
            ...own,
            repairedAt: now,
            tries,
            fixed: source,
            helped: Boolean(d.helped?.[p.id]),
          };
        // Solving a follow-up is a review of every repaired mistake it revisits, done alone only if no help was opened on this visit.
        for (const id of p.followUpOf ?? []) {
          const m = mistakes[id];
          if (m?.repairedAt)
            mistakes[id] = {
              ...m,
              reviews: [...m.reviews, { at: now, alone: !usedHelp }],
            };
        }
        return { ...d, mistakes };
      });
    } else if (kind === "submit") {
      change((d) => ({ ...d, tries: { ...d.tries, [p.id]: tries } }));
      track("incorrect_attempt", `problem-${p.id}-${tries}`);
    }
    track("code_executed", `problem-${p.id}-${kind}-${tries}`);
    const shown = out.cases.find(
      (c) => !c.ok && !c.error && typeof p.expected(c.test) === "number",
    );
    if (shown) setWasFailing(shown.test);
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

  /** "Watch" means watch: open the 3D tab and start the player, without a second button press. */
  const [watched, setWatched] = useState(false);
  const watch = () => {
    setWatched(true);
    setBottom("world");
    setPhone("replay");
    setAutoPlay(true);
  };
  const [askedWhatIf, setAskedWhatIf] = useState(false);
  /** Opens the replay's "What if" control at the earlier decision time. The replay then plays it like any other try. */
  const tryEarlier = (at: number) => {
    watch();
    setAskedWhatIf(true);
    let looks = 0;
    const look = () => {
      const open = Array.from(
        document.querySelectorAll<HTMLButtonElement>(
          '[data-testid="case-what-if"]',
        ),
      ).find((b) => b.offsetParent);
      if (!open) {
        if (++looks < 240) setTimeout(look, 250);
        return;
      }
      if (open.getAttribute("aria-expanded") !== "true") open.click();
      setTimeout(() => {
        const range = document.querySelector<HTMLInputElement>(
          '[data-testid="case-explore-value"]',
        );
        if (!range) return;
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          "value",
        )!.set!.call(range, String(at));
        range.dispatchEvent(new Event("input", { bubbles: true }));
        range.scrollIntoView({ block: "nearest" });
        range.focus();
      }, 150);
    };
    look();
  };
  const [compare, setCompare] = useState(false);
  /** What the Detective measured on this very code. */
  const [measured, setMeasured] = useState<{ source: string; found: Finding } | null>(null);
  const [rewound, setRewound] = useState<{ at: number; n: number } | null>(null);
  const failing = outcome?.cases.filter((c) => !c.ok) ?? [];
  const firstFailing = failing[Math.min(pick, failing.length - 1)];
  const story =
    firstFailing && !firstFailing.error
      ? brakeStory(p, firstFailing.test, firstFailing.got)
      : null;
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
  // What Phi may say about this run: only what the result panel already shows, and only while the code is unchanged.
  const forPhi = useMemo(() => {
    if (!outcome || stale) return { at: p.id };
    const want = first && !first.error ? p.expected(first.test) : undefined;
    const [v, D, a] = (first?.test.args ?? []) as number[];
    return {
      at: p.id,
      run: {
        title: p.title,
        passed,
        error: explained?.say,
        constant: ignoresInputs(outcome.source, p),
        call: first ? `${p.fn}(${first.test.args.map((x) => show(x)).join(", ")})` : undefined,
        got: first && !first.error ? show(first.got) : undefined,
        want: want === undefined ? undefined : show(want),
        brake: p.id === "latest-brake" && typeof first?.got === "number" && typeof want === "number" ? { v, D, a, got: first.got, want } : undefined,
        can: story ? ("rewind" as const) : undefined,
        belief: measured?.source === outcome.source ? { says: measured.found.belief, ask: measured.found.ask } : undefined,
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, outcome, stale, first, measured]);
  usePhiContext(forPhi);
  // Phi's "Rewind to that moment" opens the comparison at the last safe decision.
  const rewind = useRef(() => {});
  rewind.current = () => {
    if (!story || !firstFailing) return;
    setBottom("result");
    setPhone("result");
    setCompare(true);
    setRewound((old) => ({ at: Math.min(firstFailing.got as number, p.expected(firstFailing.test) as number), n: (old?.n ?? 0) + 1 }));
  };
  useEffect(() => {
    const go = () => rewind.current();
    window.addEventListener("phi:rewind", go);
    return () => window.removeEventListener("phi:rewind", go);
  }, []);
  const stage = canStage(p.world);
  const debugging = bottom === "world";
  // What the 3D tab plays: the failed case after a failure, otherwise the first example with the right answer.
  const example = {
    args: p.examples[0].args,
    object: p.examples[0].object,
  } as TestCase;
  const failedCase =
    first && !first.error && typeof p.expected(first.test) === "number"
      ? first
      : null;
  // After a repair, replay the test that failed last time, now with the repaired answer, so the same car is seen again.
  const repairedCase =
    passed && wasFailing
      ? outcome!.cases.find(
          (c) =>
            JSON.stringify(c.test.args) === JSON.stringify(wasFailing.args),
        )
      : undefined;
  const shownBroken = brokenCase && outcome && brokenCase.source === outcome.source ? brokenCase : null;
  const scene = shownBroken
    ? { test: shownBroken.test, answer: shownBroken.answer, mine: true }
    : failedCase
    ? { test: failedCase.test, answer: failedCase.got, mine: true }
    : repairedCase
      ? { test: repairedCase.test, answer: repairedCase.got, mine: true }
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
  // Remembered later: a follow-up solved alone after the mistake was repaired. Alone: first solved without help.
  const seedKinds = LISTED.map((q): SeedKind | null =>
    !seedsLit[LISTED.indexOf(q)]
      ? null
      : data.mistakes?.[q.id] && passedAlone(data.mistakes[q.id]) > 0
        ? "kept"
        : (data.alone?.[q.id] ?? !data.helped?.[q.id])
          ? "alone"
          : "help",
  );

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
      <ExplainerSlot problemId={p.id} />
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
            setUsedHelp(true);
            change((d) => ({ ...d, helped: { ...d.helped, [p.id]: true } }));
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
            onClick={() => {
              setAskSolution(true);
              setUsedHelp(true);
              change((d) => ({ ...d, helped: { ...d.helped, [p.id]: true } }));
            }}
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
            kinds={seedKinds}
            narrow={debugging && wide}
            count={solvedCount}
            next={next}
            journey={journey ? journeyNext(p.id, (id) => id === p.id || (ready && solved(id))) : undefined}
            rec={recommend(data, (id) => problem(id)?.title, Date.now(), p.id)}
            onTeach={(lesson) =>
              phi.ask({ intent: "teach", arg: lesson }, "Let me teach you")
            }
            stage={stage}
            copied={copied}
            onWatch={watch}
            onWatchCase={p.world ? (test, answer) => { setBrokenCase({ test, answer, source: outcome!.source }); watch(); } : undefined}
            total={outcome.total}
            source={outcome.source}
            demo={demo}
            mistake={data.mistakes?.[p.id]}
            onCheck={(check) =>
              change((d) => {
                const own = d.mistakes?.[p.id];
                return own && !own.check ? { ...d, mistakes: { ...d.mistakes, [p.id]: { ...own, check } } } : d;
              })
            }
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
            {story && (
              <div className="space-y-1" data-testid="problem-story">
                <p className="text-2xl font-semibold leading-tight">
                  {story.head[0]}
                </p>
                <p className="text-lg">{story.head.slice(1).join(" ")}</p>
              </div>
            )}
            {story?.earlier !== undefined && (
              <div
                className="space-y-2 border-l-2 border-link pl-3"
                data-testid="phi-what-if"
              >
                <p className="text-sm font-semibold uppercase tracking-wider text-link">
                  Phi asks · a written question
                </p>
                <p className="text-lg">
                  What would happen if you had braked 0.5 seconds earlier, at{" "}
                  {story.earlier.toFixed(2)} s?
                </p>
                <button
                  type="button"
                  className={secondaryAction}
                  onClick={() => tryEarlier(story.earlier!)}
                  data-testid="phi-what-if-try"
                >
                  Try it in the replay
                </button>
                {askedWhatIf && (
                  <div className="space-y-2" data-testid="phi-what-if-code">
                    <p className="text-lg">
                      When you have seen it: can you turn what you found into a
                      Python function?
                    </p>
                    <button
                      type="button"
                      className="min-h-[44px] font-semibold underline decoration-action underline-offset-4"
                      onClick={() => {
                        setBottom(outcome ? "result" : "tests");
                        setPhone("code");
                      }}
                      data-testid="phi-what-if-back"
                    >
                      Write it in the code editor
                    </button>
                  </div>
                )}
              </div>
            )}
            {story && firstFailing && (
              <div className="space-y-2">
                <button
                  type="button"
                  className={secondaryAction}
                  aria-expanded={compare}
                  onClick={() => setCompare((c) => !c)}
                  data-testid="counterfactual-open"
                >
                  {compare ? "Hide the other choices" : "Compare other choices on one timeline"}
                </button>
                {compare && (
                  <Counterfactual
                    key={rewound?.n ?? 0}
                    start={rewound?.at}
                    v={(firstFailing.test.args as number[])[0]}
                    D={(firstFailing.test.args as number[])[1]}
                    a={(firstFailing.test.args as number[])[2]}
                    got={firstFailing.got as number}
                    want={p.expected(firstFailing.test) as number}
                    source={outcome.source}
                  />
                )}
              </div>
            )}
            {p.id === "kinetic-energy" && firstFailing && typeof firstFailing.got === "number" && (
              <EnergyWorlds key={outcome.source + firstFailing.test.args.join()} source={outcome.source} args={firstFailing.test.args as [number, number]} />
            )}
            <div className="flex flex-wrap gap-3">
              {yellow === "watch" && !(debugging && wide) && (
                <button
                  type="button"
                  className={primaryAction}
                  onClick={watch}
                  data-testid="problem-watch"
                >
                  ▶ Watch why your solution failed
                </button>
              )}
              {hints < allHints.length && (
                <button
                  type="button"
                  className={secondaryAction}
                  onClick={() => {
                    setLeft("hints");
                    setUsedHelp(true);
                    setPhone("problem");
                    setHints(Math.max(1, hints));
                    change((d) => ({
                      ...d,
                      helped: { ...d.helped, [p.id]: true },
                    }));
                  }}
                >
                  {hints ? "See your hints" : "Get a hint"}
                </button>
              )}
            </div>
            <p
              className={
                story ? "text-lg font-semibold" : "text-xl font-semibold"
              }
              data-testid="problem-score"
            >
              {outcome.total - failing.length} of {outcome.total} tests pass.
            </p>
            {canDetect(p) && !first.error && (
              <Detective
                key={outcome.source}
                p={p}
                source={outcome.source}
                onWatch={stage ? (test, answer) => { setBrokenCase({ test, answer, source: outcome.source }); watch(); } : undefined}
                onFound={(found) => {
                  setMeasured({ source: outcome.source, found });
                  // What was measured on the first wrong code stays with it, for the question after the repair and for the Journal.
                  change((d) => {
                    const own = d.mistakes?.[p.id];
                    if (!own || own.repairedAt || own.seen || own.first !== outcome.source || !found.series) return d;
                    return { ...d, mistakes: { ...d.mistakes, [p.id]: { ...own, seen: { says: found.belief, arg: found.series.arg } } } };
                  });
                  // The record keeps a cause only when a known wrong idea gives every number.
                  if (found.sure !== "proved") return;
                  change((d) => {
                    const own = d.mistakes?.[p.id];
                    if (!own || own.repairedAt || own.first !== outcome.source) return d;
                    return { ...d, mistakes: { ...d.mistakes, [p.id]: { ...own, cause: found.slips.map(({ idea }) => idea).join(" ") } } };
                  });
                }}
                onHelp={() => {
                  setUsedHelp(true);
                  change((d) => ({ ...d, helped: { ...d.helped, [p.id]: true } }));
                }}
              />
            )}
            <div
              className="flex flex-wrap items-center gap-2"
              data-testid="problem-test-picker"
            >
              <p className="text-lg">
                <span className="font-semibold">
                  Test {outcome.cases.indexOf(first) + 1} of {outcome.total}
                </span>{" "}
                · {first.hidden ? "hidden" : "example"} · failed
              </p>
              {failing.length > 1 && (
                <span className="ml-auto flex gap-1">
                  <button
                    type="button"
                    className={`${secondaryAction} !min-h-[44px] !px-3`}
                    disabled={pick === 0}
                    onClick={() => setPick(pick - 1)}
                    aria-label="Previous failing test"
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    className={`${secondaryAction} !min-h-[44px] !px-3`}
                    disabled={pick >= failing.length - 1}
                    onClick={() => setPick(pick + 1)}
                    aria-label="Next failing test"
                  >
                    Next →
                  </button>
                </span>
              )}
            </div>
            {failing.length > 1 && (
              <details className="text-base">
                <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">
                  View all {failing.length} failing tests
                </summary>
                <div
                  role="group"
                  aria-label="Failing tests"
                  className="flex flex-wrap gap-2"
                >
                  {failing.map((c, k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={first === c}
                      onClick={() => setPick(k)}
                      className={`min-h-[44px] rounded-full border px-3 ${first === c ? "border-action text-link" : "border-line"}`}
                    >
                      {c.hidden ? "Hidden" : "Example"} test{" "}
                      {outcome.cases.indexOf(c) + 1}
                    </button>
                  ))}
                </div>
              </details>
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
                <Explain
                  p={p}
                  test={first.test}
                  got={first.got}
                  source={outcome.source}
                />
                {(first.got === null || first.got === undefined) && (
                  <p className="text-lg">{NO_RETURN}</p>
                )}
              </>
            )}
          </>
        )
      )}
    </div>
  );

  const worldPane = stage ? (
    <div
      className={
        big
          ? "fixed inset-0 z-50 flex flex-col bg-surface p-4 sm:p-8"
          : wide
            ? "flex h-full min-h-0 flex-col"
            : ""
      }
      data-testid="problem-world"
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-base text-muted">
          {scene.mine && repairedCase
            ? "The test that failed before, now with your repaired answer."
            : scene.mine
              ? "The failed test, with your answer beside the right one."
              : passed
                ? "Your code works. Example 1 with the right answer."
                : "Example 1 with the right answer. A failed test will play here."}
        </p>
        <button
          type="button"
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 px-2 font-semibold hover:text-link"
          onClick={() => setBig(!big)}
          aria-pressed={big}
        >
          {big ? (
            <Minimize2 size={18} aria-hidden="true" />
          ) : (
            <Maximize2 size={18} aria-hidden="true" />
          )}
          {big ? "Smaller" : "Full size"}
        </button>
      </div>
      {/* Wide screens: the picture fills the height left, with its timeline and buttons always in view. */}
      <div className={wide || big ? "min-h-0 flex-1" : ""}>
        <CaseWorld
          key={JSON.stringify([scene.test.args, String(scene.answer)])}
          world={p.world!}
          inputs={inputsOf(p, scene.test)}
          answer={scene.answer}
          expected={p.expected(scene.test) as number}
          autoOpen={autoPlay}
          fill={wide || big ? "picture" : undefined}
          table={false}
        />
      </div>
      {p.id === "latest-brake" && scene.mine && outcome && !stale && (
        <div className="mt-4">
          <BrakeTrace source={outcome.source} args={scene.test.args as [number, number, number]} />
        </div>
      )}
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
            ? "Test cases"
            : t === "result"
              ? "Results"
              : stage
                ? "▶ Visual replay"
                : "Visual replay"}
        </button>
      ))}
      {bottom === "world" && wide && (
        <button
          type="button"
          className="ml-auto min-h-[44px] px-3 font-semibold underline decoration-action underline-offset-4"
          onClick={() => setBottom(outcome ? "result" : "tests")}
          data-testid="show-code"
        >
          Show the code
        </button>
      )}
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
  const closedNote = (
    <p className="text-lg" data-testid="problem-closed-help">
      This is a follow-up challenge: it checks what you remember. Hints and the
      solution open after your first submission.
    </p>
  );
  const leftBody =
    left === "problem"
      ? problemPane
      : closedHelp
        ? closedNote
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
      <div
        className={`around shrink-0 ${bottom === "world" && wide ? "hidden" : ""}`}
      >
        <Navbar />
      </div>
      {tour && (
        <DemoBar
          tour={tour}
          did={{ run: Boolean(outcome && failedCase) || Boolean(outcome?.win), watch: watched, repair: Boolean(outcome?.win) }}
          onFix={() => setSource(DEMOS[tour].fixed)}
          onWatch={watch}
        />
      )}
      {journey && <JourneyBar problemId={p.id} solved={(id) => ready && solved(id)} failed={Boolean(failedCase)} />}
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
        <button
          type="button"
          onClick={phi.open}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded px-2 font-semibold hover:text-link"
          aria-label="Ask Phi, learning companion"
          title="Phi (Alt+Shift+P)"
          data-testid="solve-phi"
        >
          <span aria-hidden="true" className="font-heading text-xl text-link">
            Φ
          </span>{" "}
          Phi
        </button>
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

      {/* Wide screens. Coding mode: problem on the left, code above results on the right. Visual debugging mode: the replay takes
          about 70% of the width, with the explanation and measurements beside it. The editor stays mounted in both. */}
      {wide ? (
        <div
          className="grid min-h-0 flex-1"
          style={{
            gridTemplateColumns: debugging
              ? "minmax(0,3fr) 10px minmax(0,7fr)"
              : `minmax(0,${split.left}fr) 10px minmax(0,${100 - split.left}fr)`,
          }}
        >
          <section
            aria-label={debugging ? "What happened" : "The problem"}
            className="flex min-h-0 flex-col"
          >
            {debugging ? (
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-3 py-1.5">
                <p className="font-semibold text-link">Visual debugging</p>
                <button
                  type="button"
                  className={`${primaryAction} !min-h-[44px] !px-4`}
                  onClick={() => setBottom(outcome ? "result" : "tests")}
                  data-testid="show-code"
                >
                  ← Return to code
                </button>
              </div>
            ) : (
              leftTabs
            )}
            <div
              className="min-h-0 flex-1 overflow-y-auto p-5 pb-24"
              aria-live={debugging ? "polite" : undefined}
            >
              {debugging ? (outcome ? resultPane : problemPane) : leftBody}
            </div>
          </section>
          {debugging ? (
            <div className="bg-line/40" aria-hidden="true" />
          ) : (
            <Divider
              axis="x"
              value={split.left}
              min={25}
              max={65}
              label="Resize the problem and code panes"
              onChange={(left) => setSplit((v) => ({ ...v, left }))}
            />
          )}
          <section
            aria-label={
              debugging ? "Visual replay" : "Your code and its results"
            }
            className="grid min-h-0"
            style={{
              gridTemplateRows: debugging
                ? "minmax(0,1fr)"
                : `minmax(0,${split.top}fr) 10px minmax(0,${100 - split.top}fr)`,
            }}
          >
            <div className={debugging ? "hidden" : "min-h-0 overflow-hidden"}>
              {editor}
            </div>
            {!debugging && (
              <Divider
                axis="y"
                value={split.top}
                min={20}
                max={80}
                label="Resize the code and results panes"
                onChange={(top) => setSplit((v) => ({ ...v, top }))}
              />
            )}
            {debugging ? (
              <div className="min-h-0 p-4">{worldPane}</div>
            ) : (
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
            )}
          </section>
        </div>
      ) : (
        /* Phones: one pane at a time, Run and Submit fixed at the bottom. */
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            role="tablist"
            aria-label="Problem, code, results or replay"
            className="flex shrink-0 gap-1 border-b border-line px-2"
          >
            {(["problem", "code", "result", "replay"] as Phone[]).map((t) => (
              <button
                key={t}
                role="tab"
                type="button"
                aria-selected={phone === t}
                className={tabClass(phone === t)}
                onClick={() => setPhone(t)}
              >
                {t === "problem"
                  ? "Problem"
                  : t === "code"
                    ? "Code"
                    : t === "result"
                      ? "Results"
                      : stage
                        ? "▶ Replay"
                        : "Replay"}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {phone === "problem" && (
              <div className="space-y-4 p-4">
                {problemPane}
                <details
                  className="rounded border border-line p-3"
                  open={hints > 0}
                >
                  <summary className="min-h-[44px] cursor-pointer py-2 text-lg font-semibold">
                    Hints
                  </summary>
                  {closedHelp ? closedNote : hintsPane}
                </details>
                <details className="rounded border border-line p-3">
                  <summary className="min-h-[44px] cursor-pointer py-2 text-lg font-semibold">
                    Solution
                  </summary>
                  {closedHelp ? closedNote : solutionPane}
                </details>
              </div>
            )}
            {phone === "code" && <div className="h-full">{editor}</div>}
            {phone === "result" && (
              <div aria-live="polite" className="space-y-4 p-4">
                {resultPane}
                <details
                  className="rounded border border-line p-3"
                  open={!outcome}
                >
                  <summary className="min-h-[44px] cursor-pointer py-2 text-lg font-semibold">
                    Test cases
                  </summary>
                  {testsPane}
                </details>
              </div>
            )}
            {phone === "replay" && <div className="p-4">{worldPane}</div>}
          </div>
          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-line bg-surface py-2 pl-3 pr-20">
            {runBar}
          </div>
        </div>
      )}
    </div>
  );
}

/** Teach Phi after a win: Phi states a wrong idea about the same physics. Never offered in a follow-up, which is done alone. */
const TEACH: Record<string, string> = {
  "latest-brake": "braking-double",
  "braking-distance": "braking-double",
  "kinetic-energy": "energy-double",
};

/** The intentionally flawed claim of "Can you prove Phi wrong?" that matches a problem's physics. */
const PROVE: Record<string, string> = { "kinetic-energy": "energy-double", "latest-brake": "braking-double", "braking-distance": "braking-double" };

function Win({
  p,
  win,
  seeds,
  kinds,
  narrow,
  count,
  next,
  rec,
  onTeach,
  stage,
  copied,
  onWatch,
  onWatchCase,
  journey,
  onShare,
  total,
  source,
  demo = false,
  mistake,
  onCheck,
}: {
  p: Problem;
  win: NonNullable<Outcome["win"]>;
  seeds: boolean[];
  kinds: (SeedKind | null)[];
  /** In the debugging view's side column the sunflower goes above the text, so the buttons keep their width. */
  narrow: boolean;
  count: number;
  next?: Problem;
  /** The one next step that the home page, the Journal and Phi also give. */
  rec: Recommendation | null;
  onTeach: (lesson: string) => void;
  stage: boolean;
  copied: boolean;
  onWatch: () => void;
  /** Replays a case that "Try to break my solution" found, with the learner's answer. */
  onWatchCase?: (test: TestCase, answer: number) => void;
  /** On the /try journey: the next step goes on to the next problem or the results, never back to the challenge page. */
  journey?: { href: string; label: string };
  onShare: () => void;
  total: number;
  source: string;
  /** On the tour nothing is kept, so the panel must not say it was saved. */
  demo?: boolean;
  /** The repaired mistake on this problem, for Phi's question about the same idea. */
  mistake?: CodeMistake;
  onCheck: (check: NonNullable<CodeMistake["check"]>) => void;
}) {
  const attempt = win.first
    ? "on the first attempt"
    : `on attempt ${win.tries}`;
  return (
    <div
      className={`grid items-center gap-5 ${narrow ? "" : "sm:grid-cols-[auto_1fr]"}`}
      data-testid="problem-win"
    >
      <Seeds
        lit={seeds}
        kinds={kinds}
        fresh={win.seed >= 0 ? win.seed : undefined}
        size={narrow ? 110 : 150}
      />
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-wider text-link">
          {p.followUpOf
            ? win.alone
              ? "Remembered without help"
              : "Follow-up solved with help"
            : win.seed >= 0
              ? "Discovery unlocked"
              : "Solved again"}
        </p>
        <p className="font-heading text-2xl">{p.title}</p>
        {win.firstRepair && !demo && (
          <p className="text-lg font-semibold" data-testid="problem-first-repair">
            You&apos;ve just repaired your first scientific algorithm.
          </p>
        )}
        <p className="text-base text-muted" data-testid="problem-saved">
          {demo
            ? "Nothing from this tour is saved."
            : "Your progress is saved on this device. No account needed."}
        </p>
        <ul className="space-y-0.5 text-lg">
          <li>
            ✓ {total} of {total} tests passed
          </li>
          <li data-testid="problem-attempts">
            ✓ Solved {win.alone ? "on your own, " : ""}
            {attempt}
            {win.fixedError && !win.first
              ? ", after fixing a Python error"
              : ""}
          </li>
          <li>
            🌻 {count} of {seeds.length} seeds on your sunflower
          </li>
          <li className="text-base text-muted" data-testid="seed-key">
            Full seed: solved on your own. Ring: solved with a hint or the
            solution. Bright edge: remembered later in a follow-up.
          </li>
        </ul>
        {mistake?.repairedAt && !demo && <NewQuestion p={p} m={mistake} onDone={onCheck} />}
        {!p.followUpOf && rec && (
          <div
            className="border-l-2 border-action pl-3"
            data-testid="problem-recommend"
          >
            <p className="text-sm font-semibold uppercase tracking-wider text-link">
              Recommended for you
            </p>
            <p className="text-lg">{rec.text}</p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {journey ? (
            <Link href={journey.href} className={primaryAction} data-testid="problem-next">
              {journey.label} →
            </Link>
          ) : p.followUpOf ? (
            <Link
              href="/review#code-mistakes"
              className={primaryAction}
              data-testid="problem-next"
            >
              Back to the Mistake Laboratory →
            </Link>
          ) : rec ? (
            <Link
              href={rec.href}
              className={primaryAction}
              data-testid="problem-next"
            >
              {rec.label} →
            </Link>
          ) : next ? (
            <Link
              href={next.mission?.href ?? `/solve/${next.id}`}
              className={primaryAction}
              data-testid="problem-next"
            >
              Continue to {next.title} →
            </Link>
          ) : (
            <Link href="/problems" className={primaryAction}>
              See your sunflower
            </Link>
          )}
          {stage && (
            <button
              type="button"
              className={secondaryAction}
              onClick={onWatch}
              data-testid="problem-watch-win"
            >
              ▶ Watch your solution work
            </button>
          )}
          {!journey && !p.followUpOf && rec && next && (
            <Link
              href={next.mission?.href ?? `/solve/${next.id}`}
              className="min-h-[44px] content-center underline decoration-action underline-offset-4"
              data-testid="problem-next-other"
            >
              Or go on to {next.title}
            </Link>
          )}
          <button
            type="button"
            className="min-h-[44px] underline decoration-action underline-offset-4"
            onClick={onShare}
          >
            {copied ? "Link copied" : "Share this problem"}
          </button>
        </div>
        {canBreak(p) && <BreakIt key={source} p={p} source={source} onWatch={onWatchCase} />}
        {PROVE[p.id] && (
          <p className="text-lg">
            <Link href={`/prove-phi-wrong?claim=${PROVE[p.id]}`} className="font-semibold underline decoration-action underline-offset-4" data-testid="prove-wrong-link">
              Can you prove Phi wrong?
            </Link>{" "}
            Phi makes a claim about this physics on purpose, and it is flawed. Find the experiment that shows why.
          </p>
        )}
        <p className="text-base">
          <strong>What you used:</strong> {p.idea}
          {p.physics ? `. ${p.physics}` : "."}
        </p>
        {LEADS[p.id] && !rec && (
          <p className="text-base text-ink/90">{LEADS[p.id]}</p>
        )}
        {!p.followUpOf && TEACH[p.id] && (
          <p className="text-base">
            Optional:{" "}
            <button
              type="button"
              className="min-h-[44px] font-semibold underline decoration-action underline-offset-4"
              onClick={() => onTeach(TEACH[p.id])}
              data-testid="problem-teach"
            >
              Teach Phi
            </button>
            . Phi has a wrong idea about this on purpose, and you explain why.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * True only when the code itself shows it: every return gives a plain number and no argument name is used anywhere in the body.
 * Anything less certain says nothing.
 */
function ignoresInputs(source: string, p: Problem) {
  const names =
    /\((.*)\)/
      .exec(p.signature)?.[1]
      .split(",")
      .map((n) => n.trim())
      .filter(Boolean) ?? [];
  const lines = source.replace(/\r/g, "").split("\n");
  const at = lines.findIndex((l) =>
    new RegExp(`^def\\s+${p.fn}\\s*\\(`).test(l),
  );
  if (at < 0 || !names.length) return false;
  const body = lines
    .slice(at + 1)
    .filter((l) => /^\s/.test(l) || !l.trim())
    .map((l) => l.replace(/#.*/, ""));
  const returns = body.filter((l) => /^\s*return\b/.test(l));
  if (
    !returns.length ||
    !returns.every((l) => /^\s*return\s+-?\d+(\.\d+)?\s*$/.test(l))
  )
    return false;
  return !names.some((n) => body.some((l) => new RegExp(`\\b${n}\\b`).test(l)));
}

const km = (ms: number) => `${(ms * 3.6).toFixed(1)} km/h`;
const m = (x: number) => `${Math.round(x * 10) / 10} m`;

/**
 * The braking failure told as what happened to the car, from the same braking model the replay drives.
 * Only for the braking problem and an answer that is a time it can show.
 */
function brakeStory(p: Problem, test: TestCase, got: unknown) {
  const expected = p.expected(test);
  if (
    p.world !== "latest-brake" ||
    typeof got !== "number" ||
    typeof expected !== "number" ||
    got < 0 ||
    expected < 0
  )
    return null;
  const [v, D, a] = test.args as number[];
  const mine = brakeRun({ v, D, a, wait: got });
  const right = brakeRun({ v, D, a, wait: expected });
  const gap = got - expected;
  /** Phi's question after a crash: the same run, 0.5 s earlier. Only asked when that is a real decision time. */
  const earlier = gap > 0 && got - 0.5 >= 0 ? got - 0.5 : undefined;
  const head =
    gap > 0
      ? [
          `You braked ${gap.toFixed(2)} seconds too late.`,
          mine.touch ? `Your car hit the barrier at ${km(mine.touch.v)}.` : "",
          `At ${v} m/s, every extra second of waiting uses ${v} metres before braking even begins.`,
        ]
      : [
          `You braked ${(-gap).toFixed(2)} seconds earlier than you had to.`,
          `The car stops ${m(-mine.over)} before the barrier: safe, but not the last safe moment.`,
        ];
  const rows: [string, string, string][] = [
    ["Decision time", `${got.toFixed(2)} s`, `${expected.toFixed(2)} s`],
    ["Braking begins at", m(v * mine.bite), m(v * right.bite)],
    ["Stops at, on an empty road", m(mine.stop), m(right.stop)],
    [
      "Extra stopping distance needed",
      mine.over > 0 ? m(mine.over) : "none",
      "none",
    ],
    [
      "Speed at the barrier",
      mine.touch ? km(mine.touch.v) : "0 km/h, stops before it",
      right.touch ? km(right.touch.v) : "0 km/h",
    ],
  ];
  return { head: head.filter(Boolean), rows, earlier };
}

/** The measurements behind the story, and what the code itself shows. */
function Explain({
  p,
  test,
  got,
  source,
}: {
  p: Problem;
  test: TestCase;
  got: unknown;
  source: string;
}) {
  const story = brakeStory(p, test, got);
  const constant = ignoresInputs(source, p);
  if (!story && !constant) return null;
  return (
    <div className="space-y-2" data-testid="problem-explain">
      {constant && (
        <p className="text-lg" data-testid="problem-constant">
          Your function returns {show(got)} whatever the inputs are: it never
          uses{" "}
          {(/\((.*)\)/.exec(p.signature)?.[1] ?? "")
            .split(",")
            .map((n) => n.trim())
            .join(", ")}
          .
        </p>
      )}
      {story && (
        <table className="w-full max-w-xl text-left text-base">
          <thead>
            <tr className="border-b border-line">
              <th className="py-1 pr-3 font-semibold">Measurement</th>
              <th className="py-1 pr-3 font-semibold">Your code</th>
              <th className="py-1 font-semibold">Reference</th>
            </tr>
          </thead>
          <tbody>
            {story.rows.map(([name, a1, b1]) => (
              <tr key={name} className="border-b border-line/50">
                <td className="py-1 pr-3">{name}</td>
                <td className="py-1 pr-3 font-mono">{a1}</td>
                <td className="py-1 font-mono">{b1}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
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
