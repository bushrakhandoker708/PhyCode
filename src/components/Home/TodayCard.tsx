import Link from "next/link";
import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { isDue, useDiscoveries } from "@/learn/discoveries";
import { today } from "@/learn/today";
import { problem } from "@/problems/catalog";
import { homeNudge } from "@/problems/mistakes";
import { useProblems } from "@/problems/store";

/** One thing that waits for a returning learner, with the reason from their own record. A newcomer, or somebody with nothing open, sees nothing. */
export default function TodayCard({ className = "" }: { className?: string }) {
  const found = useDiscoveries();
  const store = useProblems();
  if (!found.ready || !store.ready) return null;
  const now = Date.now();
  const title = (id: string) => problem(id)?.title;
  const item = today(found.list, { now, due: (d) => isDue(d, now), title, nudge: homeNudge(store.data.mistakes, title, now) }).find((x) => x.kind !== "new");
  if (!item) return null;
  return (
    <section className={className} aria-labelledby="today-card" data-testid="home-today" data-kind={item.kind}>
      <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 border-l-4 border-link pl-5">
        <div className="min-w-0 max-w-3xl">
          <p className="text-lg font-semibold text-link">{item.heading}</p>
          <h2 id="today-card" className="text-3xl leading-tight">{item.title}</h2>
          <p className="mt-1 text-lg leading-relaxed">{item.why}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href={item.href} className={primaryAction} data-testid="home-today-go">{item.label} →</Link>
          <Link href="/review#today" className="inline-flex min-h-[44px] items-center text-muted underline underline-offset-4 hover:text-link">Open the Journal</Link>
        </div>
      </div>
    </section>
  );
}
