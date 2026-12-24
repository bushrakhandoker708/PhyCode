import { useRouter } from "next/router";
import Link from "next/link";
import React from "react";
import LearnFrame from "@/components/Learn/LearnFrame";
import ProveWrong from "@/components/Phi/ProveWrong";
import { challengeById, CHALLENGES } from "@/phi/prove";

/** One page for every claim that Phi gets wrong on purpose. ?claim= chooses it. */
export default function ProvePhiWrongPage() {
  const { query } = useRouter();
  const challenge = challengeById(String(query.claim ?? "")) ?? CHALLENGES[0];
  return (
    <LearnFrame title="Can you prove Phi wrong?" lead="Phi makes a mistake on purpose. Beat it with evidence." path={[{ name: "Laboratory", href: "/experiment" }]}>
      <nav aria-label="Claims" className="mb-6 flex flex-wrap gap-x-6 gap-y-1">
        {CHALLENGES.map(({ id, title }) => (
          <Link key={id} href={{ pathname: "/prove-phi-wrong", query: { claim: id } }} shallow scroll={false} aria-current={id === challenge.id ? "page" : undefined} className={`inline-flex min-h-[44px] items-center font-medium underline-offset-8 ${id === challenge.id ? "text-link underline decoration-action decoration-2" : "text-muted hover:text-link"}`}>
            {title}
          </Link>
        ))}
      </nav>
      <ProveWrong key={challenge.id} challenge={challenge} />
    </LearnFrame>
  );
}
