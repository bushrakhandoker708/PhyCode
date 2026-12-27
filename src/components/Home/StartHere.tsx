import Link from "next/link";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { DEMO_PROBLEM, DEMO_QUERY } from "@/problems/demo";

/**
 * Start here: the three experiences a newcomer, or a judge, should try first, straight below the first screen.
 * Each opens the same page every learner uses; nothing is set up for a demonstration. /demo leads here.
 */
const WAYS = [
  {
    id: "investigate",
    title: "Break my algorithm",
    what: "Give Phi a faulty energy formula and watch it investigate: it doubles the speed and shows your code against the physics.",
    time: "about 1 minute",
    picture: "/demo/break.jpg",
    alt: "Phi's investigation: a table of the program's energies beside the physics as the speed doubles",
    href: "/phi-investigates",
    go: "Investigate",
  },
  {
    id: "escape",
    title: "Escape Earth",
    what: "Find the minimum escape speed with ten test launches, then turn your strategy into a binary search in Python.",
    time: "about 2 minutes",
    picture: "/demo/escape.jpg",
    alt: "A rocket launching from Earth in the Escape Earth investigation",
    href: "/investigate/escape-earth",
    go: "Launch",
    extra: { href: "/mission/escape-from-earth?demo=1", label: "Try our trained AI", note: "In the Escape from Earth mission, explain a mistake in English, Bengali or Banglish and Phi Diagnose chooses the help. The model is used only in that mission." },
  },
  {
    id: "rover",
    title: "Rescue the rover",
    what: "Two searches drive the same Moon map at once. Discover why the longer route saves energy.",
    time: "about 20 seconds",
    picture: "/demo/rover.jpg",
    alt: "Two rover routes on a grey Moon map, the shorter blue one and the cheaper gold one",
    href: "/#rover",
    go: "Rescue",
  },
] as const;

export default function StartHere({ className = "" }: { className?: string }) {
  return (
    <section id="start" className={`scroll-mt-24 ${className}`} aria-labelledby="start-title">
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
              <h3 className="font-heading text-3xl">{w.title}</h3>
              <p className="mt-2 flex-1 text-lg leading-snug">{w.what}</p>
              <p className="mt-3 text-sm text-muted">{w.time} · no account</p>
              <Link href={w.href} className={`${i === 0 ? primaryAction : secondaryAction} mt-4 justify-center`} data-testid={`demo-go-${w.id}`}>
                {w.go} →
              </Link>
              {"extra" in w && (
                <p className="mt-3 text-sm text-muted">
                  <Link href={w.extra.href} className="font-semibold text-link underline underline-offset-4" data-testid="start-trained-ai">{w.extra.label} →</Link> {w.extra.note}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-base text-muted" data-testid="demo-more">
        <Link href="/ai-evidence" className="text-link underline underline-offset-4" data-testid="demo-research">How the AI works</Link>
        {" · "}
        <Link href="/mission/escape-from-earth?demo=1" className="text-link underline underline-offset-4" data-testid="demo-go-phi">Phi Diagnose, our trained classifier</Link>
        {" · "}
        <Link href="/experiment" className="text-link underline underline-offset-4">All laboratories</Link>
        {" · "}
        <Link href="/research" className="text-link underline underline-offset-4" data-testid="demo-evidence">Evaluation results</Link>
      </p>

      <p className="mt-4 text-base text-muted">
        Also:{" "}
        <Link href={`/solve/kinetic-energy?${DEMO_QUERY}`} className="text-link underline underline-offset-4" data-testid="demo-go-break">Ask Phi to break code that passes every test</Link>
        {" · "}
        <Link href={`/solve/${DEMO_PROBLEM}?${DEMO_QUERY}`} className="text-link underline underline-offset-4" data-testid="demo-start">The missing 14 metres, a 90-second braking tour</Link>
        . These are the same pages every learner uses: your code runs in your browser and nothing from the tour is saved.
      </p>
    </section>
  );
}
