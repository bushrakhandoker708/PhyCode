import type { GetStaticPaths, GetStaticProps } from "next";
import dynamic from "next/dynamic";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import SearchBox from "@/components/Learn/SearchBox";
import { usePhi, usePhiContext } from "@/components/Phi/PhiProvider";
import { INVESTIGATIONS, investigation, WAY_LABEL, waysOf } from "@/learn/discover";
import { problem } from "@/problems/catalog";
import { useProblems } from "@/problems/store";

const RainLab = dynamic(() => import("@/components/Learn/RainLab"), { ssr: false, loading: () => <p className="text-muted">Loading the experiment…</p> });

export default function WhyPage({ id }: { id: string }) {
  const item = investigation(id)!;
  const { solved } = useProblems();
  const { open } = usePhi();
  const [more, setMore] = useState(false);
  const challenge = item.challenge ? problem(item.challenge.problem) : undefined;
  const ways = waysOf(item);
  const forPhi = useMemo(() => ({ at: `why/${item.id}` }), [item.id]);
  usePhiContext(forPhi);
  return (
    <LearnFrame title={item.question} path={[{ name: "Learn", href: "/learn" }]} compact aside={<SearchBox />}>
      <div className="max-w-4xl">
        <section id="simple" aria-labelledby="answer" className="scroll-mt-6">
          <h2 id="answer" className="sr-only">
            The short answer
          </h2>
          <p className="text-xl leading-relaxed sm:text-2xl" data-testid="why-answer">
            {item.answer}
          </p>
          <button type="button" className={`${TEXT_LINK} mt-3 min-h-[44px]`} aria-expanded={more} onClick={() => setMore(!more)} data-testid="why-more">
            {more ? "Less" : "Tell me more"}
          </button>
          {more && (
            <div className="mt-2 space-y-3 text-lg">
              {item.deeper.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          )}
        </section>

        <nav aria-label="Ways to explore this question" className="mt-8" data-testid="why-ways">
          <ul className="flex flex-wrap gap-2">
            {ways.map((way) => (
              <li key={way}>
                <a href={`#${way}`} className={`${secondaryAction} !min-h-[40px] !px-4 !py-1 text-base`} data-testid={`way-${way}`}>
                  {WAY_LABEL[way]}
                </a>
              </li>
            ))}
            <li>
              <button type="button" onClick={open} className={`${secondaryAction} !min-h-[40px] !px-4 !py-1 text-base`} data-testid="why-phi">
                Ask Phi
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {item.experiment === "rain" && (
        <section id="experiment" className="mt-12 max-w-4xl scroll-mt-6" aria-labelledby="exp-title">
          <h2 id="exp-title" className="text-3xl">
            Make a cloud, then make it rain
          </h2>
          <p className="mt-2 text-lg text-muted">Warm, humid air makes a low cloud. Then find the drop size that the rising air can no longer hold up.</p>
          <div className="mt-4">
            <RainLab />
          </div>
        </section>
      )}

      <section className="mt-12 max-w-4xl" aria-labelledby="physics-title">
        <h2 id="physics-title" className="text-3xl">
          The physics in it
        </h2>
        <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          {item.physics.map(({ name, line }) => (
            <div key={name}>
              <dt className="font-heading text-xl">{name}</dt>
              <dd className="text-lg">{line}</dd>
            </div>
          ))}
        </dl>
      </section>

      {item.maths && (
        <section id="maths" className="mt-12 max-w-4xl scroll-mt-6" aria-labelledby="maths-title">
          <h2 id="maths-title" className="text-3xl">
            {item.maths.title}
          </h2>
          <ul className="mt-4 space-y-2 font-mono text-base sm:text-lg">
            {item.maths.lines.map((line) => (
              <li key={line} className="rounded bg-surface/85 px-4 py-2">
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-muted">{item.maths.note}</p>
        </section>
      )}

      {item.challenge && challenge && (
        <section id="code" className="mt-12 max-w-4xl scroll-mt-6 rounded-lg border border-line p-5 sm:p-7" aria-labelledby="code-title" data-testid="why-challenge">
          <p className="text-sm font-semibold uppercase tracking-wider text-link">
            Coding challenge · {challenge.idea} · {challenge.difficulty}
          </p>
          <h2 id="code-title" className="mt-1 text-3xl">
            {challenge.title}
          </h2>
          <p className="mt-2 text-lg">{challenge.situation}</p>
          <p className="mt-2 text-lg text-muted">{item.challenge.why}</p>
          <Link href={`/solve/${challenge.id}`} className={`${primaryAction} mt-4`} data-testid="why-challenge-go">
            {solved(challenge.id) ? "Solve it again in Python" : "Solve it in Python"} →
          </Link>
        </section>
      )}

      {item.bengali && (
        <section id="bengali" lang="bn" className="mt-12 max-w-4xl scroll-mt-6" aria-labelledby="bn-title" data-testid="why-bengali">
          <h2 id="bn-title" className="text-3xl">
            বাংলায়
          </h2>
          <p className="mt-3 text-xl leading-relaxed">{item.bengali.answer}</p>
          <p lang="en" className="mt-2 text-sm text-muted">
            Translated with AI help and not yet checked by a Bengali speaker.
          </p>
        </section>
      )}

      <section className="mt-12 max-w-4xl" aria-labelledby="next-title">
        <h2 id="next-title" className="text-3xl">
          It leads to
        </h2>
        <ul className="mt-3 grid gap-x-8 sm:grid-cols-2" data-testid="why-related">
          {item.related.map(({ q, id: other, href }) => {
            const to = other ? `/why/${other}` : href;
            return (
              <li key={q} className="border-t border-line">
                {to ? (
                  <Link href={to} className="group block py-3 text-lg">
                    <span className="group-hover:text-link">{q}</span> <span aria-hidden="true">→</span>
                  </Link>
                ) : (
                  <span className="block py-3 text-lg text-muted">{q} (not written yet)</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mt-12 max-w-4xl text-muted" aria-labelledby="sources-title" data-testid="why-sources">
        <h2 id="sources-title" className="text-2xl text-ink">
          Where this comes from
        </h2>
        <ul className="mt-2 space-y-1">
          {item.sources.map((s) => (
            <li key={s.href}>
              <a href={s.href} className={TEXT_LINK} rel="noopener noreferrer" target="_blank">
                {s.title}
              </a>
              , {s.who}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">Written by the PhyCode team from these sources, with AI help. The numbers in the experiment come from the simple model it describes.</p>
      </section>
    </LearnFrame>
  );
}

export const getStaticPaths: GetStaticPaths = async () => ({ paths: INVESTIGATIONS.map(({ id }) => ({ params: { id } })), fallback: false });
export const getStaticProps: GetStaticProps<{ id: string }> = async ({ params }) => ({ props: { id: String(params?.id) } });
