import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { problem } from "@/problems/catalog";
import { recommend } from "@/problems/mistakes";
import { useProblems } from "@/problems/store";

const HEADINGS = {
  "follow-up": "Ready for a new one?",
  due: "Can you do it alone now?",
  repair: "One test still fails",
  soon: "Ready for a new one?",
} as const;

/** The one next step for a guest who has worked in this browser, from their own mistake records. Nothing shows without a record. */
export default function NextStep() {
  const { data, ready } = useProblems();
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), []);
  const next =
    ready && now ? recommend(data, (id) => problem(id)?.title, now) : null;
  if (!next) return null;
  return (
    <section
      className="px-5 pb-6 pt-28 sm:px-10 xl:px-14"
      aria-labelledby="next-step-title"
      data-testid="welcome-next"
    >
      <div className="max-w-3xl rounded-lg border border-action bg-surface/90 p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-link">
          Your next step
        </p>
        <h2 id="next-step-title" className="mt-2 text-4xl leading-tight">
          {HEADINGS[next.kind]}
        </h2>
        <p className="mt-3 text-lg leading-relaxed">{next.text}</p>
        <Link
          href={next.href}
          className={`${primaryAction} mt-4 text-lg`}
          data-testid="welcome-next-go"
        >
          {next.label} →
        </Link>
      </div>
    </section>
  );
}
