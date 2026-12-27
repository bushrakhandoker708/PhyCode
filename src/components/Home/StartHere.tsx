import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

/**
 * Start here: the three experiences a newcomer, or a judge, should try first, straight below the first screen.
 * Each opens the same page every learner uses; nothing is set up for a demonstration. /demo leads here.
 */
const WAYS = [
  {
    id: "investigate",
    title: "Break my algorithm",
    what: "Can Phi find a mistake that passed your first test?",
    kind: "Code investigation",
    time: "1 min",
    picture: "/demo/break.jpg",
    alt: "Phi's investigation: a table of the program's energies beside the physics as the speed doubles",
    href: "/phi-investigates",
    go: "Investigate",
  },
  {
    id: "escape",
    title: "Escape Earth",
    what: "Find the slowest escape speed in just ten launches.",
    kind: "Binary search",
    time: "2 min",
    picture: "/demo/escape.jpg",
    alt: "A rocket launching from Earth in the Escape Earth investigation",
    href: "/investigate/escape-earth",
    go: "Launch",
  },
  {
    id: "rover",
    title: "Rescue the rover",
    what: "Discover why travelling further can save energy.",
    kind: "Pathfinding",
    time: "20 sec",
    picture: "/demo/rover.jpg",
    alt: "Two rover routes on a grey Moon map, the shorter blue one and the cheaper gold one",
    href: "/#rover",
    go: "Rescue",
  },
] as const;

export default function StartHere({ className = "" }: { className?: string }) {
  return (
    <section id="start" className={`scroll-mt-28 ${className}`} aria-labelledby="start-title">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">Start here · no account</p>
      <h2 id="start-title" className="mt-1 text-4xl leading-tight sm:text-5xl">What happens when your code meets physics?</h2>
      <p className="mt-3 text-xl">Three experiments. Start immediately.</p>
      <ul className="mt-8 grid gap-5 md:grid-cols-3" data-testid="demo-ways">
        {WAYS.map((w, i) => (
          <li key={w.id} className="flex flex-col overflow-hidden rounded-lg border border-line bg-surface/85" data-testid={`demo-way-${w.id}`}>
            <div className="aspect-[16/10] w-full overflow-hidden border-b border-line bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.picture} alt={w.alt} width={800} height={500} loading={i === 0 ? "eager" : "lazy"} className="h-full w-full object-cover" />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="font-mono text-sm text-link" aria-hidden="true">0{i + 1}</p>
              <h3 className="mt-1 font-heading text-3xl">{w.title}</h3>
              <p className="mt-2 flex-1 text-lg leading-snug">{w.what}</p>
              <p className="mt-3 text-sm text-muted" data-testid={`demo-meta-${w.id}`}>{w.kind} · {w.time}</p>
              <Link href={w.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-4 justify-center`} data-testid={`demo-go-${w.id}`}>
                {w.go} →
              </Link>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-5 rounded-lg border border-line bg-surface/85 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between" data-testid="demo-more">
        <div className="max-w-2xl">
          <h3 className="font-heading text-3xl">Meet the intelligence behind Phi</h3>
          <p className="mt-2 text-lg leading-snug">Explore our multilingual misconception classifier, trained on 1,116 examples across three languages.</p>
          <p className="mt-2 text-sm text-muted" data-testid="demo-go-phi-note">Phi Diagnose runs in your browser and is used in the Escape from Earth mission: explain a mistake in English, Bengali or Banglish.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/mission/escape-from-earth?demo=1" className={`${primaryAction} justify-center`} data-testid="start-trained-ai">Try Phi Diagnose →</Link>
          <Link href="/ai-evidence" className={`${secondaryAction} justify-center`} data-testid="demo-research">View evaluation</Link>
        </div>
      </div>
    </section>
  );
}
