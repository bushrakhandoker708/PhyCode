import Link from "next/link";
import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL } from "@/components/Learn/LearnFrame";
import { useDiscoveries } from "@/learn/discoveries";
import { EVIDENCE_ORDER, EVIDENCE_TEXT, nextInvestigation, recordOf } from "@/learn/record";
import { problem } from "@/problems/catalog";
import { useProblems } from "@/problems/store";

const title = (id: string) => problem(id)?.title;

/**
 * The record sorted by the kind of evidence: on your own, with help, mistakes that came back, remembered later,
 * and used somewhere new. Counts and plain lines only, and one investigation to do next with its reason.
 */
export default function RecordKinds() {
  const { list, ready } = useDiscoveries();
  const { data, ready: loaded } = useProblems();
  if (!ready || !loaded) return null;
  const record = recordOf(data, list, title);
  const next = nextInvestigation(data, list, title);
  const any = EVIDENCE_ORDER.some((k) => record[k].length);
  return (
    <section className={`${PANEL} mt-8`} aria-labelledby="record-title" data-testid="record">
      <h2 id="record-title" className="text-3xl">What your record shows</h2>
      <p className="mt-2 text-muted">Each line is something you did in this browser. There are no scores: a count only says how many times.</p>
      {any ? (
        <dl className="mt-6 grid gap-4 md:grid-cols-2">
          {EVIDENCE_ORDER.map((k) => (
            <div key={k} className="rounded-lg border border-line p-4" data-testid="record-kind" data-kind={k} data-count={record[k].length}>
              <dt className="flex items-baseline justify-between gap-3">
                <span className="text-xl font-semibold text-heading">{EVIDENCE_TEXT[k].title}</span>
                <span className="font-mono text-lg">{record[k].length}</span>
              </dt>
              <dd className="mt-1 text-sm text-muted">{EVIDENCE_TEXT[k].means}</dd>
              {record[k].length > 0 && (
                <dd className="mt-3">
                  <ul className="space-y-1">
                    {record[k].slice(0, 4).map((l, i) => (
                      <li key={i}><Link href={l.href} className="underline decoration-line underline-offset-4 hover:text-link">{l.text}</Link></li>
                    ))}
                  </ul>
                  {record[k].length > 4 && <p className="mt-1 text-sm text-muted">and {record[k].length - 4} more.</p>}
                </dd>
              )}
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-6" data-testid="record-none">Nothing yet. Your first solved problem or investigation will appear here.</p>
      )}
      {next && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-elevated/60 p-4" data-testid="record-next">
          <div>
            <p className="text-sm uppercase tracking-wide text-muted">Next investigation</p>
            <p className="text-xl font-semibold text-heading">{next.title}</p>
            <p className="mt-1" data-testid="record-next-why">{next.why}</p>
          </div>
          <Link href={next.href} className={primaryAction} data-testid="record-next-go">Open it</Link>
        </div>
      )}
    </section>
  );
}
