import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import { readLab } from "@/labs/session";
import { JOINED } from "@/labs/tasks";
import { WORDS } from "@/labs/words";
import { readMotion } from "@/learn/calculus";
import { CLAIMS } from "@/learn/claims";
import { EQUATIONS, equationById, findEquation, type Found } from "@/learn/equations";
import { useLearn } from "@/learn/store";

export default function ExperimentPage() {
  const router = useRouter();
  const { data, owner } = useLearn();
  // What was reached and tried, from this browser.
  const [tried, setTried] = useState<Record<string, number>>({});
  const [won, setWon] = useState<string[]>([]);
  useEffect(() => {
    const records = JOINED.map((id) => readLab(owner, id));
    setTried(Object.fromEntries(records.map((r) => [r.id, r.tries.length])));
    setWon(records.filter((r) => r.won.length > 0).map((r) => r.id));
  }, [owner]);
  const now = JOINED.find((id) => !won.includes(id)) ?? JOINED[0];
  const begun = won.length > 0 || Boolean(tried[now]);
  const [text, setText] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  return (
    <LearnFrame title="Laboratory" lead="Change something, guess what will happen, and watch it in 3D." aside={<Link href="/learn" className="inline-flex min-h-[44px] items-center text-lg underline decoration-action underline-offset-8 hover:text-link">The chapters →</Link>}>
      <Link href={`/experiment/${now}`} className="night group relative block overflow-hidden rounded-lg bg-paper" data-testid="start-here">
        <Image src={`/labs/cards/${now}.webp`} alt="" width={1200} height={600} priority className="h-[22rem] w-full object-cover sm:h-[26rem]" unoptimized />
        <span className="absolute inset-0 bg-gradient-to-t from-paper via-paper/45 to-transparent sm:bg-gradient-to-r" aria-hidden="true" />
        <span className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2 p-6 sm:max-w-xl sm:p-9">
          <span className="text-lg font-semibold text-link">{begun ? "Go on here" : "Start here"}</span>
          <span className="font-heading text-4xl leading-tight text-ink sm:text-5xl">{WORDS[now].card}</span>
          <span className="mt-3 inline-flex min-h-[52px] items-center rounded bg-action px-7 text-xl font-semibold text-onAction group-hover:bg-actionHover">{begun ? "Go on" : "Try it"}</span>
        </span>
      </Link>

      <h2 className="mt-14 text-4xl">All experiments</h2>
      <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" data-testid="worlds">
        {JOINED.map((id) => (
          <li key={id}>
            <Link href={`/experiment/${id}`} className="group block h-full overflow-hidden rounded-lg bg-surface/85 hover:bg-elevated">
              <Image src={`/labs/cards/${id}.webp`} alt="" width={1200} height={600} className="aspect-[2/1] w-full object-cover" unoptimized />
              <span className="block p-5">
                <span className="block font-heading text-2xl leading-snug group-hover:text-link sm:text-3xl">{WORDS[id]?.card ?? equationById(id)!.title}</span>
                <span className="mt-1 flex justify-between gap-4 text-muted">
                  {equationById(id)!.title}
                  {won.includes(id) && <span className="text-success">Reached</span>}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 text-3xl">In 2D for now</h2>
      <ul className="mt-4 flex flex-wrap gap-x-10 gap-y-3 text-lg">
        {EQUATIONS.filter(({ id }) => !JOINED.includes(id)).map(({ id, title }) => (
          <li key={id}>
            <Link href={`/experiment/${id}`} className="inline-flex min-h-[44px] items-center text-link underline underline-offset-4">{WORDS[id]?.card ?? title}</Link>
          </li>
        ))}
      </ul>

      <section className={`${PANEL} mt-14 lg:p-8`} aria-labelledby="explain">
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
          <span className="mt-1 block text-lg">Paste a throw from your homework. Play with it, then code it.</span>
        </Link>
        <Link href="/experiment/motion" className="group mt-4 block rounded-lg bg-elevated p-6 hover:bg-[#464A32]">
          <span className="block font-heading text-3xl group-hover:text-link">Your own motion</span>
          <span className="mt-1 block text-lg">Type <span className="font-mono">x = 4e^(-t/2) cos(3t)</span> and watch it move.</span>
        </Link>
      </section>

      <section className="mt-14" aria-labelledby="claims">
        <h2 id="claims" className="text-4xl">Can you trust this answer?</h2>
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
