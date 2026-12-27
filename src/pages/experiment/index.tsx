import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import Maths from "@/components/Learn/Maths";
import { codeOf, LESSONS } from "@/labs/feedback";
import { readLab, type LabRecord } from "@/labs/session";
import { offer, SHELF, SUBJECTS, surprise, unfinished, type Subject } from "@/labs/shelf";
import { JOINED, TASKS } from "@/labs/tasks";
import { WORDS } from "@/labs/words";
import { readMotion } from "@/learn/calculus";
import { CLAIMS } from "@/learn/claims";
import { mysteryOf } from "@/learn/daily";
import { equationById, findEquation, type Found } from "@/learn/equations";
import { useLearn } from "@/learn/store";

const CHIP = "min-h-[44px] rounded px-4 font-semibold bg-surface/85 text-muted hover:text-link aria-pressed:bg-elevated aria-pressed:text-link";
/** The physics, what it teaches, and how much work it is. */
const About: React.FC<{ id: string }> = ({ id }) => (
  <span className="mt-1 block">
    <span className="block text-muted">{equationById(id)!.title}</span>
    <span className="mt-2 block text-lg leading-snug">{SHELF[id].learn}</span>
    <span className="mt-2 block text-muted">{SHELF[id].level} · about {SHELF[id].minutes} min</span>
  </span>
);

export default function ExperimentPage() {
  const router = useRouter();
  const { data, owner } = useLearn();
  // What was tried and reached, from this browser.
  const [records, setRecords] = useState<LabRecord[]>([]);
  useEffect(() => setRecords(JOINED.map((id) => readLab(owner, id))), [owner]);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [open, setOpen] = useState(false);
  const of = (id: string) => records.find((r) => r.id === id);
  const reached = (id: string) => of(id)?.won.length ?? 0;
  const now = offer(records);
  const left = of(now.id) && unfinished(of(now.id)!);
  const mystery = mysteryOf();
  const shown = JOINED.filter((id) => (subject ? SHELF[id].subjects.includes(subject) : open || id !== now.id) && !(open && reached(id)));
  const wins = records.filter((r) => r.won.length);
  const surprises = records.flatMap((r) => { const s = surprise(r); return s ? [{ id: r.id, ...s }] : []; });
  const [text, setText] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  return (
    <LearnFrame title="Laboratory" lead="Change something, guess what will happen, and watch it in 3D." aside={<Link href="/learn" className="inline-flex min-h-[44px] items-center text-lg underline decoration-action underline-offset-8 hover:text-link">The chapters →</Link>}>
      <Link href={`/experiment/${now.id}`} className="group grid overflow-hidden rounded-lg bg-surface/85 hover:bg-elevated md:grid-cols-[3fr_2fr]" data-testid="start-here">
        <Image src={`/labs/cards/${now.id}.webp`} alt="" width={1200} height={600} priority className="aspect-[2/1] h-full w-full object-cover" unoptimized />
        <span className="flex flex-col items-start justify-center gap-2 p-6 lg:p-9">
          <span className="text-lg font-semibold text-link">{{ resume: "Carry on where you stopped", start: "Start here", next: "Next for you", again: "You reached them all. Once more?" }[now.kind]}</span>
          <span className="font-heading text-3xl leading-tight xl:text-4xl">{WORDS[now.id].card}</span>
          {left ? <span className="text-lg" data-testid="resume-lab">{left.last} <span className="text-muted">{left.target}</span></span> : <About id={now.id} />}
          <span className="mt-3 inline-flex min-h-[52px] items-center rounded bg-action px-7 text-xl font-semibold text-onAction group-hover:bg-actionHover">{left ? "Go on" : "Run experiment"}</span>
        </span>
      </Link>

      <Link href="/experiment/rover" className="group mt-8 grid overflow-hidden rounded-lg bg-surface/85 hover:bg-elevated md:grid-cols-[2fr_3fr]" data-testid="rover-card">
        <span className="order-2 flex flex-col items-start justify-center gap-2 p-6 md:order-1 lg:p-9">
          <span className="text-lg font-semibold text-link">Algorithms in 3D</span>
          <span className="font-heading text-3xl leading-tight xl:text-4xl">Which way home?</span>
          <span className="block text-muted">Depth-first, breadth-first, greedy, Dijkstra and A*</span>
          <span className="block text-lg leading-snug">Watch five searches bring a rover to its base on the Moon. The shortest way is not the cheapest.</span>
          <span className="mt-3 inline-flex min-h-[52px] items-center rounded bg-action px-7 text-xl font-semibold text-onAction group-hover:bg-actionHover">Drive the rover</span>
        </span>
        <Image src="/labs/cards/rover.webp" alt="" width={1200} height={600} className="order-1 aspect-[2/1] h-full w-full object-cover md:order-2" unoptimized />
      </Link>

      <Link href="/experiment/electricity" className="group mt-5 grid overflow-hidden rounded-lg bg-surface/85 hover:bg-elevated md:grid-cols-[3fr_2fr]" data-testid="electricity-card">
        <Image src="/labs/cards/electricity.webp" alt="" width={1200} height={600} className="aspect-[2/1] h-full w-full object-cover" unoptimized />
        <span className="flex flex-col items-start justify-center gap-2 p-6 lg:p-9">
          <span className="text-lg font-semibold text-link">Electricity in 3D</span>
          <span className="font-heading text-3xl leading-tight xl:text-4xl">What makes a lamp bright?</span>
          <span className="block text-lg leading-snug">Read the meter, find V = I × R yourself, and use it on two lamps.</span>
          <span className="mt-3 inline-flex min-h-[52px] items-center rounded bg-action px-7 text-xl font-semibold text-onAction group-hover:bg-actionHover">Switch it on</span>
        </span>
      </Link>

      <p className="mt-6"><Link href="/films" className="inline-flex min-h-[44px] items-center gap-2 text-lg text-link underline underline-offset-4" data-testid="lab-films"><span aria-hidden="true">▶</span> Watch the films: short narrated explanations with captions</Link></p>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h2 className="text-4xl">Experiments</h2>
        <div role="group" aria-label="Subject" className="flex flex-wrap gap-2" data-testid="subjects">
          {[null, ...SUBJECTS].map((name) => (
            <button key={name ?? "All"} type="button" aria-pressed={subject === name} onClick={() => setSubject(name)} className={CHIP}>{name ?? "All"}</button>
          ))}
          {wins.length > 0 && <button type="button" aria-pressed={open} onClick={() => setOpen(!open)} className={`${CHIP} sm:ml-4`}>Not reached yet</button>}
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" data-testid="worlds">
        {shown.map((id) => {
          const code = codeOf(id);
          const begun = of(id) && unfinished(of(id)!);
          return (
            <li key={id} className="group relative flex flex-col overflow-hidden rounded-lg bg-surface/85 hover:bg-elevated" data-testid={`card-${id}`}>
              <Image src={`/labs/cards/${id}.webp`} alt="" width={1200} height={600} className="aspect-[2/1] w-full object-cover" unoptimized />
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-2xl leading-snug sm:text-3xl">
                  {/* The link covers the card, and the coding link lies above it. */}
                  <Link href={`/experiment/${id}`} className="after:absolute after:inset-0 group-hover:text-link">{WORDS[id].card}</Link>
                </h3>
                <About id={id} />
                {(reached(id) > 0 || begun) && <p className={`mt-2 ${begun ? "text-link" : "text-success"}`}>{begun ? begun.last : `Reached ${reached(id)} of ${Math.max(reached(id), TASKS[id].goals.length)} targets`}</p>}
                <Link href={code.href} className="relative z-10 mt-auto block min-h-[44px] pt-4 leading-snug hover:text-link">
                  <span className="font-semibold text-link">Code it →</span> {code.title}<span className="block text-muted">{code.idea}</span>
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
      {shown.length === 0 && <p className="mt-5 text-lg" role="status">You reached a target in all of these.</p>}

      {(wins.length > 0 || surprises.length > 0) && (
        <div className="mt-14 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {wins.length > 0 && (
            <section aria-labelledby="found" data-testid="found">
              <h2 id="found" className="text-3xl">What you found out</h2>
              <ul className="mt-3 space-y-2 text-lg">
                {wins.map((r) => <li key={r.id}>{SHELF[r.id].learn} <Link href={`/experiment/${LESSONS[r.id].next}`} className="whitespace-nowrap text-link underline underline-offset-4">Where this leads →</Link></li>)}
              </ul>
            </section>
          )}
          {surprises.length > 0 && (
            <section aria-labelledby="surprises" data-testid="surprises">
              <h2 id="surprises" className="text-3xl">Not what you expected</h2>
              <ul className="mt-3 space-y-2 text-lg">
                {surprises.map((s) => <li key={s.id}>You predicted “{s.expected}”, but {s.got}. <Link href={`/experiment/${s.id}`} className="whitespace-nowrap text-link underline underline-offset-4">Try it again →</Link></li>)}
              </ul>
            </section>
          )}
        </div>
      )}

      <p className="mt-12 text-lg"><span className="text-muted">Today&apos;s mystery: </span><Link href={mystery.href} className="text-link underline underline-offset-4">{mystery.question}</Link></p>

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
        <Link href="/experiment/nature" className={`${TEXT_LINK} ml-6`} data-testid="nature">
          The sunflower and Saturn
        </Link>
      </section>
    </LearnFrame>
  );
}
