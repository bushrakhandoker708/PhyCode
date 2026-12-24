import { useEffect, useMemo, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { bracketed, readFunction } from "@/learn/expr";
import { runMission } from "@/mission/run";
import type { Problem, TestCase } from "@/problems/catalog";
import { detect, META, plan, type Finding, type Series } from "@/problems/detective";

type Run = { results?: { result?: unknown; error?: string }[]; error?: string; status?: string };

const say = (x: number | null) => (x === null ? "no answer" : !Number.isFinite(x) ? "not a number" : Number(x.toPrecision(5)).toLocaleString("en-GB", { maximumFractionDigits: 4 }));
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
 * The Misconception Detective, below a wrong answer: what the student's own numbers say, a small table that shows it, and Phi's question.
 * The code is run again on more cases. The checked physics decides what is right, and a cause is named only when it gives every number.
 */
export default function Detective({ p, source, onWatch, onFound, onHelp }: { p: Problem; source: string; onWatch?: (test: TestCase, answer: number) => void; onFound?: (found: Finding) => void; onHelp?: () => void }) {
  const [found, setFound] = useState<Finding | null | "busy">("busy");
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const tell = useRef(onFound);
  tell.current = onFound;

  useEffect(() => {
    let here = true;
    const todo = plan(p);
    runMission<Run>(source, p.fn, todo.tests.map(({ args, object }) => ({ args, object })), 60).then((run) => {
      if (!here) return;
      const result = run.results?.length === todo.tests.length ? detect(p, todo, run.results) : null;
      setFound(result);
      if (result) tell.current?.(result);
    });
    return () => {
      here = false;
    };
  }, [p, source]);

  const read = useMemo(() => reading(source), [source]);
  if (found === "busy")
    return (
      <p className="text-base text-muted" role="status" data-testid="detective-busy">
        Phi is looking for the pattern in your numbers…
      </p>
    );
  // Nothing to say when the code gives no numbers: the error message above already explains that.
  if (!found || found.got === null) return null;

  const meta = META[p.id];
  const table = found.series;
  const input = table && meta.inputs[table.arg];
  const others = table ? meta.inputs.map((one, i) => ({ ...one, at: table.rows[0].args[i] })).filter((_, i) => i !== table.arg) : [];
  const [one, two] = table?.rows ?? [];
  const truth = table && one.want > 0 && two.want > 0 && Math.abs(two.args[table.arg] / one.args[table.arg] - 2) < 1e-9 ? two.want / one.want : null;
  const right = truth === null ? undefined : CHOICES.find(({ ratio }) => Math.abs(ratio - truth) < 1e-6);
  const shape = found.category === "power" || found.category === "swapped" || found.category === "unused";

  return (
    <section className="space-y-3 border-l-2 border-link pl-3 text-lg" aria-label="What your code believes" data-testid="detective">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">Phi looked at your numbers</p>
      <p className="font-semibold" data-testid="detective-belief">
        {found.belief} {found.sure !== "open" && "Let’s investigate whether that is true."}
      </p>
      {read && (
        <p className="text-base">
          Python reads line {read.line} as <code className="break-words">{read.grouped}</code>.
        </p>
      )}
      {table && input && (
        <>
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
        </>
      )}
      <p data-testid="detective-ask">
        <strong>Phi asks:</strong> {found.ask}
      </p>
      {right && shape && input && (
        <div className="space-y-2">
          <p className="text-base">In the physics column, what happens to the {meta.output.name} when the {input.name} doubles?</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label={`What happens when the ${input.name} doubles`}>
            {CHOICES.map(({ ratio, text }) => (
              <button key={text} type="button" className={secondaryAction} aria-pressed={picked === ratio} onClick={() => setPicked(ratio)} data-testid="detective-choice">
                {text}
              </button>
            ))}
          </div>
          {picked !== null && (
            <p role="status" data-testid="detective-said">
              {picked === right.ratio
                ? `Yes: from ${say(one.want)} to ${say(two.want)}${unit(meta.output.unit)}. Which part of your line should make that happen? Change it and run again.`
                : `Look again: physics goes from ${say(one.want)} to ${say(two.want)}${unit(meta.output.unit)}. How many times is that?`}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        {onWatch && typeof found.got === "number" && (
          <button type="button" className={secondaryAction} onClick={() => onWatch(found.test, found.got as number)} data-testid="detective-watch">
            ▶ Watch the smallest case that fails
          </button>
        )}
        {found.slips.length > 0 && !open && (
          <button
            type="button"
            className="min-h-[44px] font-semibold underline decoration-action underline-offset-4"
            onClick={() => {
              setOpen(true);
              onHelp?.();
            }}
            data-testid="detective-reveal"
          >
            Tell me the mistake
          </button>
        )}
      </div>
      {open && (
        <div className="space-y-1" data-testid="detective-idea">
          {found.slips.map((slip) => (
            <p key={slip.id}>{slip.idea}</p>
          ))}
          <p className="text-base text-muted">This idea gives exactly your numbers in all {found.tried} cases Phi tried.</p>
        </div>
      )}
      {found.sure !== "proved" && <p className="text-base">Phi does not know which idea in your code causes this. It only shows what the numbers do.</p>}
      <p className="text-base text-muted">Your code was run on {found.tried} cases and compared with the checked physics. No AI model decided what is right.</p>
    </section>
  );
}
