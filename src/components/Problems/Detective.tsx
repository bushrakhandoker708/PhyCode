import { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Answers from "@/components/Investigate/Answers";
import { bracketed, readFunction } from "@/learn/expr";
import { runMission } from "@/mission/run";
import type { Problem, TestCase } from "@/problems/catalog";
import { detect, META, plan, type Finding, type Series } from "@/problems/detective";
import { investigate, type Case } from "@/problems/investigator";
import { LAWS } from "@/problems/suspects";
import { lesson, question } from "@/problems/teach";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { useQuill } from "@/components/Phi/PhiProvider";
import type { Pose } from "@/phi/quill";
import TwoCases from "./TwoCases";

type Run = { results?: { result?: unknown; error?: string }[]; error?: string; status?: string };

const say = (x: number | null) => (x === null ? "no answer" : !Number.isFinite(x) ? "not a number" : Number(x.toPrecision(7)).toLocaleString("en-GB", { maximumFractionDigits: 4 }));
const unit = (u: string) => (u ? ` ${u}` : "");

/** How Python groups the student's line, read from its syntax tree. Null when the function is not one simple line of maths. */
function reading(source: string) {
  try {
    const { value, text, line } = readFunction(source.replace(/\r/g, "").trim());
    const grouped = bracketed(value);
    return grouped.length <= 120 ? { text, line, grouped } : null;
  } catch {
    return null;
  }
}

/** The student's numbers and the physics, over the one input that grows. */
function Lines({ rows, arg }: { rows: Series["rows"]; arg: number }) {
  const all = rows.flatMap(({ got, want }) => [got, want]).filter((y): y is number => y !== null && Number.isFinite(y));
  const top = Math.max(...all, 0);
  const low = Math.min(...all, 0);
  const span = top - low || 1;
  const first = rows[0].args[arg];
  const wide = rows[rows.length - 1].args[arg] - first || 1;
  const at = (x: number, y: number) => `${20 + ((x - first) / wide) * 260},${130 - ((y - low) / span) * 115}`;
  const points = (key: "got" | "want") => rows.filter((row) => row[key] !== null && Number.isFinite(row[key])).map((row) => at(row.args[arg], row[key]!));
  return (
    <svg viewBox="0 0 300 145" className="w-full max-w-md" role="img" aria-label="The line of your code (dashed) and the line of physics (solid) drawn from the table above">
      <line x1="20" x2="280" y1={130 - (-low / span) * 115} y2={130 - (-low / span) * 115} className="stroke-line" strokeWidth="1" />
      <polyline points={points("want").join(" ")} fill="none" className="stroke-link" strokeWidth="3" />
      <polyline points={points("got").join(" ")} fill="none" className="stroke-ink" strokeWidth="3" strokeDasharray="7 5" />
      {points("got").map((xy) => <circle key={xy} cx={xy.split(",")[0]} cy={xy.split(",")[1]} r="4" className="fill-ink" />)}
      {points("want").map((xy) => <circle key={xy} cx={xy.split(",")[0]} cy={xy.split(",")[1]} r="4" className="fill-link" />)}
    </svg>
  );
}

const CHOICES = [
  { ratio: 1, text: "It stays the same" },
  { ratio: 0.5, text: "It halves" },
  { ratio: Math.SQRT2, text: "It grows about 1.4 times" },
  { ratio: 2, text: "It doubles" },
  { ratio: 4, text: "It becomes four times as large" },
];

/**
 * The Misconception Detective, below a wrong answer. It keeps three things apart: what was measured, what is only possible, and what is not
 * known. The code is run again on more cases, and the checked physics decides what is right. Phi then removes every possible cause that does
 * not give the student's numbers. It never names a cause by itself: in tests on new programs it was not reliable enough for that. It asks, and
 * the student can always answer "None of these".
 */
export default function Detective({ p, source, quiet, onWatch, onFound, onHelp }: { p: Problem; source: string; /** Said when there is nothing to investigate. Without it nothing is shown. */ quiet?: string; onWatch?: (test: TestCase, answer: number) => void; onFound?: (found: Finding) => void; onHelp?: () => void }) {
  const [found, setFound] = useState<Finding | null | "busy">("busy");
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [study, setStudy] = useState<Case | null>(null);
  const [meant, setMeant] = useState<string | null>(null);
  const tell = useRef(onFound);
  tell.current = onFound;

  useEffect(() => {
    let here = true;
    const todo = plan(p);
    runMission<Run>(source, p.fn, todo.tests.map(({ args, object }) => ({ args, object })), 60).then((run) => {
      if (!here) return;
      const result = run.results?.length === todo.tests.length ? detect(p, todo, run.results) : null;
      const checked = result && investigate(p, LAWS[p.id], META[p.id], todo, run.results!, source);
      setStudy(checked);
      if (result && checked) {
        // The chat asks what the panel asks, and a cause goes into the record only when the rules and the search agree on it.
        const next = lesson(checked, result, META[p.id]);
        result.ask = next.text || question(checked, META[p.id], null)?.text || result.ask;
        if (result.sure === "proved" && !(checked.level === "one" && checked.kinds[0] === result.category)) result.sure = "shape";
      }
      setFound(result);
      if (result) tell.current?.(result);
    });
    return () => {
      here = false;
    };
  }, [p, source]);

  const read = useMemo(() => reading(source), [source]);
  const quill = useQuill();
  const face = (pose: Pose) => !quill.hidden && <PhiAvatar pose={pose} place="mark" size={52} reducedMotion={quill.quiet} />;
  if (found === "busy")
    return (
      <p className="flex items-center gap-3 text-base text-muted" role="status" data-testid="detective-busy">
        {face("thinking")}
        Phi is looking for the pattern in your numbers…
      </p>
    );
  // Nothing to say when the code gives no numbers: the error message above already explains that.
  if (!found || !study || found.got === null) return quiet ? <p className="text-lg" data-testid="detective-quiet">{quiet}</p> : null;

  const meta = META[p.id];
  const table = found.series;
  const input = table && meta.inputs[table.arg];
  const others = table ? meta.inputs.map((one, i) => ({ ...one, at: table.rows[0].args[i] })).filter((_, i) => i !== table.arg) : [];
  const [one, two] = table?.rows ?? [];
  const truth = table && one.want > 0 && two.want > 0 && Math.abs(two.args[table.arg] / one.args[table.arg] - 2) < 1e-9 ? two.want / one.want : null;
  const right = truth === null ? undefined : CHOICES.find(({ ratio }) => Math.abs(ratio - truth) < 1e-6);
  const shape = study.level === "one" && ["power", "swapped", "unused"].includes(study.kinds[0]);
  const next = lesson(study, found, meta, read?.grouped);
  const rows = found.series?.rows.filter(({ got, want }) => got !== null && got !== -1 && want > 0) ?? [];
  const factor = rows.length > 1 && rows.every(({ got, want }) => Math.abs((got! / want) / (rows[0].got! / rows[0].want) - 1) < 1e-6) ? rows[0].got! / rows[0].want : null;
  const asks = question(study, meta, factor);
  /** An answer about one's own code is an opinion: nobody judges it, but Phi says what follows from it. */
  const meantSays = (id: string) => {
    const chosen = study.left.find((one) => one.id === id);
    if (!chosen) return "Then Phi does not know the cause. Your numbers above are still certain. Follow the smallest failing case through your code, line by line.";
    if (study.shown) return "Good. Change your code and run it again: Phi then checks every case once more.";
    return `That fits your numbers. ${chosen.does ? `A function that ${chosen.does}` : chosen.says} ${chosen.does ? "gives exactly what your code gives" : "This gives exactly what your code gives"}. Physics gives ${say(found.want as number)}${unit(meta.output.unit)} for the smallest failing case. What has to change?`;
  };

  return (
    <section className="space-y-3 border-l-2 border-link pl-3 text-lg" aria-label="What your code believes" data-testid="detective">
      <div className="flex items-start gap-3">
        {/* Pleased only after an answer that the page has checked. */}
        {face(picked !== null && right && shape ? (picked === right.ratio ? "delighted" : "thinking") : study.level === "open" ? "unsure" : asks ? "curious" : "explaining")}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-link">Measured</p>
          <p className="font-semibold" data-testid="detective-belief">
            {found.belief}
          </p>
        </div>
      </div>
      {read && (
        <p className="text-base">
          Python reads line {read.line} as <code className="break-words">{read.grouped}</code>.
        </p>
      )}
      {table && input && (
        <>
          <p className="text-base">Phi&apos;s experiment: two cases in which only the {input.name} is different.</p>
          <TwoCases rows={table.rows} arg={table.arg} meta={meta} />
          <details>
          <summary className="min-h-[44px] cursor-pointer py-2 text-base font-semibold">One more case, and a graph</summary>
          <div className="overflow-x-auto">
            <table className="w-full max-w-xl text-left text-base" data-testid="detective-table">
              <caption className="pb-1 text-left text-muted">
                {others.length ? `Only the ${input.name} changes. ${others.map((o) => `${o.name[0].toUpperCase()}${o.name.slice(1)}: ${say(o.at)}${unit(o.unit)}`).join(". ")}.` : `Only the ${input.name} changes.`}
              </caption>
              <thead>
                <tr className="border-b border-line">
                  <th className="py-1 pr-3 font-semibold">{input.name[0].toUpperCase() + input.name.slice(1)}</th>
                  <th className="py-1 pr-3 font-semibold">Your code</th>
                  <th className="py-1 font-semibold">Physics</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map(({ args, got, want }) => (
                  <tr key={args[table.arg]} className="border-b border-line/50">
                    <td className="py-1 pr-3">{say(args[table.arg])}{unit(input.unit)}</td>
                    <td className="py-1 pr-3 font-mono">{say(got)}{got === null || got === -1 ? "" : unit(meta.output.unit)}</td>
                    <td className="py-1 font-mono">{want === -1 ? "-1 (not possible)" : `${say(want)}${unit(meta.output.unit)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Lines rows={table.rows} arg={table.arg} />
          <p className="text-base text-muted">Dashed line: your code. Solid line: physics.</p>
          </details>
        </>
      )}
      <details className="text-base" data-testid="detective-steps">
        <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">
          How Phi investigated: {study.started} possible causes, {study.left.length === 0 ? "none left" : `${study.left.length} left`}
        </summary>
        <ol className="list-decimal space-y-1 pl-6">
          {study.steps.map((step, i) => (
            <li key={i}>
              <code>{p.fn}({step.args.map(say).join(", ")})</code>: your code {say(step.got)}, physics {say(step.want)}. {step.before === step.after ? "No cause could be ruled out." : `${step.before - step.after} of ${step.before} causes ruled out.`}
            </li>
          ))}
        </ol>
        <p className="pt-1 text-muted">Phi starts with the smallest case that fails. After that it picks the test on which the remaining causes disagree most. What is left was compared with all {study.tried} cases.</p>
      </details>
      <p className="text-sm font-semibold uppercase tracking-wider text-link">{study.shown ? "Next step" : study.level === "open" ? "Not known" : "Possible explanation"}</p>
      <div data-testid="detective-next" data-move={next.move}>
        <p className="font-semibold">{next.title}</p>
        {next.text && <p data-testid="detective-ask">{next.text}</p>}
        <p className="text-base text-muted">{next.why}</p>
      </div>
      {asks && (study.level === "ask" || study.kinds[0] === "units" || open) && (
        <div className="space-y-2" data-testid="detective-question">
          <p>
            <strong>Phi asks:</strong> {asks.text}
          </p>
          <Answers
            list={[...asks.options, { id: "none", says: "None of these" }].map(({ id, says }) => ({ id, text: says, says: meantSays(id) }))}
            picked={meant}
            pick={(id) => {
              setMeant(id);
              if (id !== "none") onHelp?.();
            }}
            label="Your answer to Phi"
            testId={() => "detective-meant"}
            saysId="detective-meant-said"
          />
        </div>
      )}
      {right && shape && input && (
        <div className="space-y-2">
          <p className="text-base">In the physics column, what happens to the {meta.output.name} when the {input.name} doubles?</p>
          <Answers
            row
            list={CHOICES.map(({ ratio, text }) => ({
              id: String(ratio), text, right: ratio === right.ratio,
              says: ratio === right.ratio
                ? `From ${say(one.want)} to ${say(two.want)}${unit(meta.output.unit)}. ${right.ratio === 4 ? `Why four times, when the ${input.name} only doubled?` : "Why?"} Which part of your line should make that happen? Change it and run again.`
                : `Look again: physics goes from ${say(one.want)} to ${say(two.want)}${unit(meta.output.unit)}. How many times is that?`,
            }))}
            picked={picked === null ? null : String(picked)}
            pick={(id) => setPicked(Number(id))}
            label={`What happens when the ${input.name} doubles`}
            testId={() => "detective-choice"}
            saysId="detective-said"
          />
          {/* Read from the two measured cases above, so it is right for any program. */}
          {picked === right.ratio && one.got !== null && two.got !== null && one.got > 0 && two.got > 0 && (
            <dl className="grid grid-cols-3 gap-2 text-base" data-testid="detective-times">
              {([[input.name, two.args[table!.arg] / one.args[table!.arg], "text-ink"], [`${meta.output.name}, your code`, two.got / one.got, "text-ink"], [`${meta.output.name}, physics`, two.want / one.want, "text-link"]] as const).map(([name, times, color]) => (
                <div key={name} className="flex flex-col justify-between rounded bg-paper p-3">
                  <dt className="leading-tight first-letter:uppercase">{name}</dt>
                  <dd className={`mt-1 font-mono text-2xl ${color}`}>×{Number(times.toPrecision(3))}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {onWatch && typeof found.got === "number" && (
          <button type="button" className={secondaryAction} onClick={() => onWatch(found.test, found.got as number)} data-testid="detective-watch">
            ▶ Watch the smallest case that fails
          </button>
        )}
        {study.level === "one" && asks && study.kinds[0] !== "units" && !open && (
          <button
            type="button"
            className="min-h-[44px] font-semibold underline decoration-action underline-offset-4"
            onClick={() => {
              setOpen(true);
              onHelp?.();
            }}
            data-testid="detective-reveal"
          >
            Let Phi ask me what I meant
          </button>
        )}
      </div>
      <p className="text-base text-muted">Your code was run on {found.tried} cases and compared with the checked physics. Phi searched the possible causes with rules and expected information. No trained model was used here.</p>
    </section>
  );
}
