import type { GetStaticPaths, GetStaticProps } from "next";
import Link from "next/link";
import React, { useEffect } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import ClaimLab from "@/components/Learn/ClaimLab";
import LearnFrame from "@/components/Learn/LearnFrame";
import { CLAIMS, claimById } from "@/learn/claims";
import { useLearn } from "@/learn/store";

export default function ClaimPage({ id }: { id: string }) {
  const claim = claimById(id)!;
  const learn = useLearn();
  const { visit } = learn;
  useEffect(() => {
    visit({ href: `/experiment/claims/${claim.id}`, title: claim.title, detail: "Testing an AI claim" });
  }, [claim, visit]);
  const next = CLAIMS[(CLAIMS.indexOf(claim) + 1) % CLAIMS.length];
  return (
    <LearnFrame title={claim.title} lead="Is this answer right? Decide from evidence, not from how it sounds." path={[{ name: "Experiment", href: "/experiment" }]}>
      <ClaimLab claim={claim} learn={learn} />
      <p className="mt-10 border-t border-line pt-6">
        <Link href={`/experiment/claims/${next.id}`} className={secondaryAction}>
          Next claim: {next.title}
        </Link>
      </p>
    </LearnFrame>
  );
}

export const getStaticPaths: GetStaticPaths = () => ({ paths: CLAIMS.map(({ id }) => ({ params: { claim: id } })), fallback: false });
export const getStaticProps: GetStaticProps = ({ params }) => ({ props: { id: params!.claim } });
