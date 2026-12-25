import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import { helped, isDue, nextDue, progressOf, useDiscoveries, type Discovery } from "@/learn/discoveries";
import { problem } from "@/problems/catalog";
import { SCHEDULE_DAYS } from "@/problems/mistakes";

const dateOf = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** What the learner thought and what their own run showed, in their order. Only saved facts appear. */
export function story(d: Discovery): string[] {
  const out: string[] = [];
  if (d.prediction && d.observed) out.push(d.prediction.right ? `You predicted ${d.prediction.said}, and your experiment agreed: ${d.observed}` : `You predicted ${d.prediction.said}. Your experiment showed something else: ${d.observed}`);
  else if (d.prediction) out.push(`You predicted ${d.prediction.said}.`);
  else if (d.observed) out.push(d.observed);
  if (d.principle) out.push(d.principle);
  if (d.mistake) out.push(d.mistake.fixed ? `Your first code ${d.mistake.what}. You repaired it.` : `Your code ${d.mistake.what}. It is not repaired yet.`);
  return out.map((s) => (/[.?!]$/.test(s) ? s : `${s}.`));
}

function help(d: Discovery): string {
  if (d.solution) return "You opened the full solution.";
  if (d.hints) return `You used ${d.hints} ${d.hints === 1 ? "hint" : "hints"}.`;
  return d.finished ? "You used no hints." : "";
}

function transfer(d: Discovery): string {
  if (!d.transfer) return d.finished ? "You did not try the new situation." : "";
  if (!d.transfer.right) return "The new situation is not solved yet.";
  return d.transfer.alone ? "You solved the new situation on your own." : "You solved the new situation with help.";
}

function Item({ d, now }: { d: Discovery; now: number }) {
  const next = d.next ? problem(d.next) : undefined;
  const due = nextDue(d);
  const alone = d.reviews.filter((r) => r.alone).length;
  return (
    <li className="border-t border-line py-6" data-testid="discovery" data-id={d.id}>
      <h3 className="font-heading text-2xl">{d.title}</h3>
      <div className="mt-2 max-w-prose space-y-1 text-lg">
        {story(d).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <p className="mt-2 text-muted">{[help(d), transfer(d)].filter(Boolean).join(" ")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!d.finished ? (
          <Link href={d.href} className={primaryAction} data-testid="discovery-resume">
            Carry on where you stopped
          </Link>
        ) : next && due !== null ? (
          isDue(d, now) ? (
            <Link href={`/solve/${next.id}`} className={primaryAction} data-testid="discovery-next">
              Today: {next.title.replace(/^(Follow-up|Return journey): /, "")}
            </Link>
          ) : (
            <p data-testid="discovery-later">
              Next: <span className="font-semibold">{next.title.replace(/^(Follow-up|Return journey): /, "")}</span>, on {dateOf(due)}.
            </p>
          )
        ) : next ? (
          <p data-testid="discovery-done">You came back to it {SCHEDULE_DAYS.length} times without help.</p>
        ) : null}
        {d.finished && (
          <Link href={d.href} className={secondaryAction}>
            Run the experiment again
          </Link>
        )}
      </div>
      {d.finished && next && alone > 0 && due !== null && <p className="mt-2 text-sm text-muted">Came back {alone} of {SCHEDULE_DAYS.length} times without help.</p>}
    </li>
  );
}

/** The Journal's discoveries: one per investigation, with what to do next. Shown only once there is one. */
export default function Discoveries() {
  const { list, ready } = useDiscoveries();
  const now = Date.now();
  if (!ready || !list.length) return null;
  const p = progressOf(list, now);
  const counts = [
    [p.investigated, "investigated", "investigated"],
    [p.repaired, "idea repaired", "ideas repaired"],
    [p.alone, "new situation solved alone", "new situations solved alone"],
    [p.due, "challenge waiting today", "challenges waiting today"],
  ] as const;
  return (
    <section id="discoveries" className={`${PANEL} mb-8 scroll-mt-28 lg:p-8`} aria-labelledby="discoveries-title" data-testid="discoveries">
      <h2 id="discoveries-title" className="text-4xl">
        My discoveries
      </h2>
      <p className="mt-2 max-w-prose text-muted">What you predicted, what your own experiments showed, and what comes back to test it. Kept in this browser on this device.</p>
      <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2" data-testid="discovery-counts">
        {counts.map(([n, one, many]) => (
          <li key={one}>
            <span className="font-heading text-3xl text-link">{n}</span> {n === 1 ? one : many}
          </li>
        ))}
      </ul>
      <ul className="mt-4">
        {list.map((d) => (
          <Item key={d.id} d={d} now={now} />
        ))}
      </ul>
      {list.some((d) => helped(d)) && <p className="mt-2 text-sm text-muted">A challenge solved with help comes back the next day; one solved alone moves on to the next gap: {SCHEDULE_DAYS.join(", ")} days.</p>}
      <p className="mt-2 text-sm">
        <Link href="/learn" className={TEXT_LINK}>
          Start another investigation
        </Link>
      </p>
    </section>
  );
}
