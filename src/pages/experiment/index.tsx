import Link from "next/link";
import { useRouter } from "next/router";
import React, { useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import { readMotion } from "@/learn/calculus";
import { CLAIMS } from "@/learn/claims";
import { EQUATIONS, findEquation, type Found } from "@/learn/equations";
import { useLearn } from "@/learn/store";

export default function ExperimentPage() {
  const router = useRouter();
  const { data } = useLearn();
  const [text, setText] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  return (
    <LearnFrame title="Laboratory" lead="Explain an equation by moving its numbers, or test whether an answer is right.">
      <section className={`${PANEL} lg:p-8`} aria-labelledby="explain">
        <h2 id="explain" className="text-4xl">Explain my equation</h2>
        <form
          className="mt-5 flex max-w-3xl flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const next = findEquation(text);
            setFound(next);
            if (next.kind === "match") return void router.push(`/experiment/${next.equation.id}`);
            // Not in the list, but a motion can still be drawn and differentiated.
            try {
              readMotion(text);
              if (next.kind === "none") router.push({ pathname: "/experiment/motion", query: { eq: text } });
            } catch {}
          }}
        >
          <input aria-label="Your equation" value={text} onChange={(event) => (setText(event.target.value), setFound(null))} placeholder="s = ut + 1/2 at^2" maxLength={120} autoComplete="off" spellCheck={false} className="min-h-[50px] min-w-0 flex-1 basis-64 rounded border border-[#8D824F] bg-paper px-4 font-mono text-lg text-ink placeholder-muted" />
          <button type="submit" className={primaryAction}>
            Explain it
          </button>
        </form>
        <div role="status">
          {found?.kind === "none" && <p className="mt-4 text-amber">{found.reason}</p>}
          {found?.kind === "near" && (
            <p className="mt-4">
              <span className="text-amber">This is close to an equation PhyCode knows, but it gives other values. </span>
              Did you mean <Maths left={found.equation.left} right={found.equation.python} />?{" "}
              <Link href={`/experiment/${found.equation.id}`} className="font-semibold text-link underline underline-offset-4">
                Open {found.equation.title.charAt(0).toLowerCase() + found.equation.title.slice(1)}
              </Link>
            </p>
          )}
        </div>
        <Link href="/experiment/your-problem" className="group mt-8 block rounded-lg bg-elevated p-6 hover:bg-[#464A32]" data-testid="your-problem">
          <span className="block font-heading text-3xl group-hover:text-link">Bring your own problem</span>
          <span className="mt-1 block text-lg">Paste a projectile problem from your homework. Change the angle and watch the path, see the equations with your numbers, then write the Python and practise alone.</span>
        </Link>
        <Link href="/experiment/motion" className="group mt-4 block rounded-lg bg-elevated p-6 hover:bg-[#464A32]">
          <span className="block font-heading text-3xl group-hover:text-link">Your own motion</span>
          <span className="mt-1 block text-lg">Type any position or speed over time, like <span className="font-mono">x = 4e^(-t/2) cos(3t)</span>. Get its graphs, its motion, the derivative step by step, and the Python.</span>
        </Link>
        <h3 className="mt-10 text-3xl">Or choose one</h3>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {EQUATIONS.map((equation) => (
            <li key={equation.id}>
              <Link href={`/experiment/${equation.id}`} className="group flex h-full min-h-[7.5rem] flex-col justify-between gap-4 rounded-lg bg-paper/70 p-5 hover:bg-elevated">
                <span className="group-hover:text-link">{equation.title}</span>
                <span className="text-3xl">
                  <Maths left={equation.left} right={equation.python} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="claims">
        <h2 id="claims" className="text-4xl">Can you trust this answer?</h2>
        <p className="mt-2 max-w-prose text-muted">Prepared examples of things an AI might say. Some are right, and some are not.</p>
        <ul className="mt-6 grid grid-cols-1 gap-x-10 md:grid-cols-2 xl:grid-cols-3">
          {CLAIMS.map(({ id, claim, title }) => (
            <li key={id}>
              <Link href={`/experiment/claims/${id}`} className="group block py-5">
                <span className="block text-sm text-link">
                  {title}
                  {data?.claims[id] && ", done"}
                </span>
                <span className="mt-1 block font-heading text-2xl leading-snug group-hover:text-link">“{claim}”</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14">
        <h2 className="text-4xl">Gravity Lab</h2>
        <p className="mt-2 max-w-prose text-lg">Write the law of gravity in Python and watch the orbit it makes. Three missions.</p>
        <a href="/gravity.html" className={TEXT_LINK}>
          Open the Gravity Lab
        </a>
      </section>
    </LearnFrame>
  );
}
