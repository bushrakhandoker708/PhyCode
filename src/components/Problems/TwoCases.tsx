import type { Meta, Series } from "@/problems/detective";

const say = (x: number | null) => (x === null ? "no answer" : Number(x.toPrecision(6)).toLocaleString("en-GB", { maximumFractionDigits: 3 }));

/** Phi's experiment: two cases that differ in one input. The bars have one scale, so the four numbers can be compared by eye. */
export default function TwoCases({ rows, arg, meta }: { rows: Series["rows"]; arg: number; meta: Meta }) {
  const pair = rows.slice(0, 2);
  const top = Math.max(...pair.flatMap(({ got, want }) => [got ?? 0, want]), 1e-300);
  const bar = (x: number | null) => `${x === null || x <= 0 ? 0 : Math.max(1.5, (100 * x) / top)}%`;
  const unit = (u: string) => (u ? ` ${u}` : "");
  return (
    <div className="grid gap-3 sm:grid-cols-2" data-testid="detective-cases">
      {pair.map(({ args, got, want }, i) => (
        <div key={i} className="rounded bg-paper p-3">
          <p className="font-semibold">Case {"AB"[i]}</p>
          <p className="text-base">
            {meta.inputs.map((input, k) => (
              <span key={input.name} className={`mr-3 inline-block ${k === arg ? "font-semibold text-link" : ""}`}>
                {input.name}: {say(args[k])}{unit(input.unit)}
              </span>
            ))}
          </p>
          {([["Your code", got, "bg-ink"], ["Physics", want, "bg-action"]] as const).map(([name, x, color]) => (
            <div key={name} className="mt-2 text-base">
              <p className="flex flex-wrap justify-between gap-x-3">
                <span>{name}</span>
                <span className="font-mono">{x === -1 ? "-1 (not possible)" : `${say(x)}${x === null ? "" : unit(meta.output.unit)}`}</span>
              </p>
              <div className="mt-1 h-2 rounded bg-line/60" aria-hidden="true">
                <div className={`h-2 rounded ${color}`} style={{ width: bar(x) }} />
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
