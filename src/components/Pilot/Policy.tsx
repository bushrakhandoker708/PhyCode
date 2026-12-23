import React from "react";
import LearnFrame from "@/components/Learn/LearnFrame";

/** A plain page of text for About, Privacy and Terms. Every one is marked as a draft until the owner approves it. */
export default function Policy({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <LearnFrame title={title} lead={lead} reading>
      <div className="max-w-3xl space-y-5 text-lg leading-relaxed [&_h2]:mt-10 [&_h2]:text-3xl [&_li]:ml-6 [&_li]:list-disc">
        <p className="rounded border border-line p-4 text-muted">Draft of 23 December 2026, written for the public beta. It has not been reviewed by a lawyer.</p>
        {children}
      </div>
    </LearnFrame>
  );
}
