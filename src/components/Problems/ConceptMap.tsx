import Link from "next/link";
import { problem } from "@/problems/catalog";
import { conceptStates, LEVEL_TEXT, withDiscoveries, type Level } from "@/problems/concepts";
import { useDiscoveries } from "@/learn/discoveries";
import { useProblems } from "@/problems/store";

const href = (id: string) => problem(id)?.mission?.href ?? `/solve/${id}`;
const mark: Record<Level, string> = { none: "○", trying: "◔", helped: "◑", alone: "●", remembered: "✦" };
/** How a seed looks: gold when shown alone, muted green when learned with help, an outline when it needs another go, faint when untouched. */
const SEED: Record<Level, { fill: string; stroke: string; word: string }> = {
  remembered: { fill: "#f2c84b", stroke: "#fff3c4", word: "shown alone and remembered later" },
  alone: { fill: "#f2c84b", stroke: "#f2c84b", word: "shown on your own" },
  helped: { fill: "#8fa05a", stroke: "#8fa05a", word: "learned with help" },
  trying: { fill: "none", stroke: "#f2c84b", word: "needs another go" },
  none: { fill: "none", stroke: "rgba(239,228,191,0.25)", word: "not discovered yet" },
};

/** The sunflower as a map: one seed per idea on a golden-angle spiral. A seed opens that idea's evidence and next step. */
function Sunflower({ states }: { states: ReturnType<typeof conceptStates> }) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  return (
    <figure className="mb-6 flex flex-wrap items-center gap-6" data-testid="concept-sunflower">
      <svg viewBox="-120 -120 240 240" className="h-64 w-64 shrink-0" role="list" aria-label="Your ideas as seeds of a sunflower">
        {Array.from({ length: 21 }, (_, k) => (
          <ellipse key={k} cx={0} cy={-90} rx={9} ry={20} fill="rgba(242,200,75,0.18)" transform={`rotate(${(k * 360) / 21})`} aria-hidden="true" />
        ))}
        <circle r={78} fill="rgba(20,22,12,0.85)" aria-hidden="true" />
        {states.map((st, i) => {
          const r = 14 + 60 * Math.sqrt((i + 0.5) / states.length);
          const x = r * Math.cos(i * golden);
          const y = r * Math.sin(i * golden);
          const look = SEED[st.level];
          return (
            <a key={st.concept.id} href={`#idea-${st.concept.id}`} role="listitem" aria-label={`${st.concept.name}: ${look.word}`} data-testid={`seed-${st.concept.id}`} data-level={st.level}>
              <title>{`${st.concept.name}: ${look.word}`}</title>
              <circle cx={x} cy={y} r={8} fill={look.fill} stroke={look.stroke} strokeWidth={2} className="cursor-pointer hover:opacity-80" />
            </a>
          );
        })}
      </svg>
      <figcaption className="space-y-1 text-base">
        {(["alone", "helped", "trying", "none"] as Level[]).map((l) => (
          <p key={l} className="flex items-center gap-2">
            <svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill={SEED[l].fill} stroke={SEED[l].stroke} strokeWidth="2" /></svg>
            {SEED[l].word[0].toUpperCase() + SEED[l].word.slice(1)}
          </p>
        ))}
        <p className="text-muted">Press a seed to see its evidence and next step.</p>
      </figcaption>
    </figure>
  );
}

const when = (t?: number) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "");

/**
 * The Journal's map of ideas: for each one, what the learner's own record shows, and one next step.
 * Rules on evidence only, kept in this browser; no score, no percentage.
 */
export default function ConceptMap() {
  const { data, ready, solved } = useProblems();
  const found = useDiscoveries();
  if (!ready || !found.ready) return null;
  const states = withDiscoveries(conceptStates(
    data,
    solved,
    (id) => problem(id)?.title,
    (id) => Boolean(problem(id) && !problem(id)!.followUpOf && !problem(id)!.unlisted),
  ), found.list);
  const shown = states.filter((s) => s.level !== "none");
  return (
    <section id="ideas" className="mt-16 scroll-mt-28" aria-labelledby="ideas-title" data-testid="concept-map">
      <h2 id="ideas-title" className="mb-2 text-4xl">
        What you have shown
      </h2>
      <p className="mb-4 max-w-3xl text-lg text-muted">
        Each idea, with the evidence from your own problems and investigations, and one next step. These are plain rules on what you did, not a score, and they stay in this browser.
      </p>
      <Sunflower states={states} />
      {!shown.length && (
        <p className="text-lg" data-testid="concept-empty">
          No evidence yet. Solve or try a problem and it appears here.
        </p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {(shown.length ? [...shown, ...states.filter((s) => s.level === "none")] : states).map((s) => (
          <li key={s.concept.id} id={`idea-${s.concept.id}`} className={`scroll-mt-28 rounded border border-line p-4 ${s.level === "none" ? "opacity-70" : ""}`} data-testid={`concept-${s.concept.id}`} data-level={s.level}>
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
