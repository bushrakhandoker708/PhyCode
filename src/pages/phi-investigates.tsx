import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import { problem } from "@/problems/catalog";
import { META } from "@/problems/detective";

const Detective = dynamic(() => import("@/components/Problems/Detective"), { ssr: false });

/** Three wrong programs, one for each thing Phi can do: show a test that tells much, ask, and say "I do not know". Everything is worked out when the button is pressed. */
const CASES = [
  { id: "cause", name: "Phi finds a telling test", intro: "This program should give the energy of a moving car.", problem: "kinetic-energy", code: "def kinetic_energy(m, v):\n    return 0.5 * m * v\n" },
  { id: "question", name: "Phi has to ask", intro: "Every answer is 1,000 times too small. Several mistakes do exactly that.", problem: "kinetic-energy", code: "def kinetic_energy(m, v):\n    return 0.5 * m * v ** 2 / 1000\n" },
  { id: "unknown", name: "Phi does not know", intro: "This program walks through the fall in steps that are too large.", problem: "fall-time", code: "def fall_time(h):\n    t = 0\n    while 4.905 * t * t < h:\n        t = t + 0.1\n    return t\n" },
];
const STEPS: [string, string][] = [
  ["Your code runs", "in your browser, on about 40 cases. The checked physics decides what is right."],
  ["Phi lists possible causes", "It changes the equation in every way a student might: a lost square, a wrong unit, missing brackets, a swapped input."],
  ["Phi picks the most telling test", "The one on which the remaining causes disagree most. Causes that do not give your number are ruled out."],
  ["Enough evidence?", "Whatever is left only fits your numbers. It is not proof of what you were thinking. So Phi asks you, and you can answer “none of these”. If nothing is left, Phi says that it does not know."],
  ["You repair the code", "Phi chooses the next step to show, and a new problem checks whether the idea stays."],
];
const FOLD = "min-h-[44px] cursor-pointer py-2 font-heading text-2xl hover:text-link sm:text-3xl";

/** What the evidence will look like, before there is any: the same two cases with no numbers in them. */
const Waiting: React.FC<{ output: string }> = ({ output }) => (
  <div data-testid="case-waiting">
    <p className="text-sm font-semibold uppercase tracking-wider text-link">Nothing measured yet</p>
    <p className="mt-1 text-lg leading-snug">Press “Let Phi investigate”. Then you see here:</p>
    <div className="mt-4 grid gap-3 sm:grid-cols-2" aria-hidden="true">
      {["Case A", "Case B"].map((name) => (
        <div key={name} className="rounded bg-paper p-3 text-muted max-sm:last:hidden">
          <p className="font-semibold">{name}</p>
          {["Your code", "Physics"].map((who) => (
            <div key={who} className="mt-2 text-base">
              <p className="flex justify-between"><span>{who}</span><span className="font-mono">?</span></p>
              <div className="mt-1 h-2 rounded bg-line/60" />
            </div>
          ))}
        </div>
      ))}
    </div>
    <ol className="mt-4 list-decimal space-y-1 pl-6 text-[17px] leading-snug">
      <li>The {output} from your program beside the {output} from physics.</li>
      <li>Which possible causes Phi ruled out, and with which tests.</li>
      <li>What Phi thinks you should look at next, or what it has to ask you.</li>
    </ol>
  </div>
);
export default function PhiInvestigates() {
  const [at, setAt] = useState(0);
  const [code, setCode] = useState(CASES[0].code);
  const [run, setRun] = useState<{ source: string; n: number } | null>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const one = CASES[at];
  const meta = META[one.problem];
  return (
    <LearnFrame compact title="How Phi investigates" lead="A wrong answer has a cause. Phi tests for it, and asks when tests are not enough." path={[{ name: "What is AI here", href: "/ai-evidence" }]}>
      <div className="grid gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,9fr)_minmax(0,11fr)] lg:items-start">
        <div className="space-y-3">
          <div role="group" aria-label="Three examples" className="flex flex-wrap gap-x-5">
            {CASES.map(({ id, name, code: text }, i) => (
              <button key={id} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setCode(text); setRun(null); }} className={`min-h-[44px] text-left text-[17px] font-semibold underline-offset-8 ${i === at ? "text-link underline decoration-action decoration-2" : "hover:underline"}`} data-testid={`case-${id}`}>
                {i + 1}. {name}
              </button>
            ))}
          </div>
          <p className="text-lg leading-snug">{one.intro}</p>
          <label className="block text-base font-semibold">
            The program. You can change it.
            <textarea ref={editor} value={code} onChange={(e) => { setCode(e.target.value); setRun(null); }} rows={Math.min(9, Math.max(4, code.split("\n").length))} spellCheck={false} className="mt-1 w-full rounded border border-line bg-surface p-3 font-mono text-base" data-testid="case-code" />
          </label>
          {/* True for this program only: 0.5 × 1,000 × 1 and 0.5 × 1,000 × 1² are both 500. */}
          {one.id === "cause" && code === one.code && (
            <p className="text-[17px] leading-snug" data-testid="case-first-test">
              <strong className="text-success">✓ The first test passes:</strong> 1,000 kg at 1 m/s gives 500 J, as physics does. Is the program right?
            </p>
          )}
          <p className="text-base text-muted" data-testid="case-inputs">
            Inputs: {meta.inputs.map(({ name, unit }) => (unit ? `${name} in ${unit}` : name)).join(", ")}. Answer: {meta.output.name} in {meta.output.unit}.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={`${primaryAction} text-lg`} onClick={() => setRun((r) => ({ source: code, n: (r?.n ?? 0) + 1 }))} data-testid="case-run">
              Let Phi investigate
            </button>
            <button type="button" className={`${secondaryAction} disabled:opacity-50`} disabled={!run && code === one.code} onClick={() => { setCode(one.code); setRun(null); editor.current?.focus({ preventScroll: true }); }} data-testid="case-reset">
              Reset
            </button>
          </div>
        </div>
        <div aria-live="polite" className="rounded-lg bg-surface/85 p-4 sm:p-6 lg:min-h-[25rem]" data-testid="case-evidence">
          {run ? (
            <Detective key={`${one.id}${run.n}`} p={problem(one.problem)!} source={run.source} quiet="Every answer is right, so there is nothing to investigate. If the program stopped with an error, check it and try again." />
          ) : (
            <Waiting output={meta.output.name} />
          )}
        </div>
      </div>

      <details className="mt-10 border-t border-line pt-3">
      <summary className={FOLD}><h2 className="inline">What happens inside</h2></summary>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-5" data-testid="phi-steps">
        {STEPS.map(([name, text], i) => (
          <li key={name} className="border-t-2 border-link pt-3">
            <p className="text-lg font-semibold">
              {i + 1}. {name}
            </p>
            <p className="mt-1 text-base leading-relaxed">{text}</p>
          </li>
        ))}
      </ol>
      </details>

      <details className="mt-3 border-t border-line pt-3">
      <summary className={FOLD}><h2 className="inline">Why we built it this way, and how well it works</h2></summary>
      <div className="mt-3 max-w-3xl space-y-4 text-lg leading-relaxed" data-testid="phi-results">
        <p>We tested seven ways to find the mistake in a program: rules, small trained models, a language model, and mixtures. The mixtures scored highest, and they were also wrong with confidence. So Phi does not guess. It checks what can be measured, and asks about the rest.</p>
        <p>
          We wrote the pass marks down before each test, and an AI wrote most of the new programs. On the first set of 285, this search found the cause in <strong>83 of 103</strong> programs with one mistake; our older rules found 53. On the next set of 138 it found only <strong>15 of 34</strong>, and the rules found 24. But there the rules pointed at a wrong cause for 32 programs, and this search for 7.
        </p>
        <p>
          In both sets it accused <strong>none of 158</strong> right programs. Still, it missed two of our five pass marks. So Phi may choose the next test and the next question, but it does not name your mistake for you.
        </p>
        <p>No program came from a real student yet, and we make no claim that this improves learning. No trained model is used on this page.</p>
        <p>
          <Link href="/ai-evidence" className={TEXT_LINK}>What is AI in PhyCode, and how well it works</Link>
        </p>
      </div>
      </details>
    </LearnFrame>
  );
}
