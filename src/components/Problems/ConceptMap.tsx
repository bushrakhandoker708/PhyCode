import Link from "next/link";
import { problem } from "@/problems/catalog";
import { conceptStates, LEVEL_TEXT, type Level } from "@/problems/concepts";
import { useProblems } from "@/problems/store";

const href = (id: string) => problem(id)?.mission?.href ?? `/solve/${id}`;
const mark: Record<Level, string> = { none: "○", trying: "◔", helped: "◑", alone: "●", remembered: "✦" };
const when = (t?: number) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "");

/**
 * The Journal's map of ideas: for each one, what the learner's own record shows, and one next step.
 * Rules on evidence only, kept in this browser; no score, no percentage.
 */
export default function ConceptMap() {
  const { data, ready, solved } = useProblems();
  if (!ready) return null;
  const states = conceptStates(
    data,
    solved,
    (id) => problem(id)?.title,
    (id) => Boolean(problem(id) && !problem(id)!.followUpOf && !problem(id)!.unlisted),
  );
  const shown = states.filter((s) => s.level !== "none");
  return (
    <section id="ideas" className="mt-16 scroll-mt-28" aria-labelledby="ideas-title" data-testid="concept-map">
      <h2 id="ideas-title" className="mb-2 text-4xl">
        What you have shown
      </h2>
      <p className="mb-4 max-w-3xl text-lg text-muted">
        Each idea, with the evidence from your own problems and one next step. These are plain rules on what you did, not a score, and they stay in this browser.
      </p>
      {!shown.length && (
        <p className="text-lg" data-testid="concept-empty">
          No evidence yet. Solve or try a problem and it appears here.
        </p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {(shown.length ? [...shown, ...states.filter((s) => s.level === "none")] : states).map((s) => (
          <li key={s.concept.id} className={`rounded border border-line p-4 ${s.level === "none" ? "opacity-70" : ""}`} data-testid={`concept-${s.concept.id}`} data-level={s.level}>
            <p className="text-xl font-semibold">
              <span aria-hidden="true" className="mr-2 text-link">
                {mark[s.level]}
              </span>
              {s.concept.name}
            </p>
            <p className="text-base text-link">{LEVEL_TEXT[s.level]}</p>
            {s.evidence.length > 0 && (
              <ul className="mt-1 list-disc pl-5 text-base">
                {s.evidence.map((e, i) => (
                  <li key={i}>
                    {e.text}
                    {e.at ? <span className="text-muted"> ({when(e.at)})</span> : null}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-base">
              <strong>Next:</strong> {s.next.text}{" "}
              {s.next.problem && (
                <Link href={href(s.next.problem)} className="font-semibold underline decoration-action underline-offset-4" data-testid={`concept-next-${s.concept.id}`}>
                  {problem(s.next.problem)?.title ?? s.next.problem} →
                </Link>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
