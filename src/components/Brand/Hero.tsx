import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import FlowerArt from "./FlowerArt";
import { GOLDEN_ANGLE } from "./phyllotaxis";
import SeedMath, { SEEDS } from "./SeedMath";

const GROW_MS = 1800;

/** The opening page: a painted sunflower that shows the rule its seeds follow, and lets the reader change it. */
const Hero: React.FC = () => {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [angle, setAngle] = useState(GOLDEN_ANGLE);
  const [count, setCount] = useState(0);

  // The seeds arrive in the order in which the rule places them.
  useEffect(() => {
    if (!open) return setCount(0);
    if (reduced) return setCount(SEEDS);
    let frame = 0;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const part = Math.min(1, (now - began) / GROW_MS);
      setCount(Math.max(1, Math.round(SEEDS * part * part)));
      if (part < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [open, reduced]);

  const golden = Math.abs(angle - GOLDEN_ANGLE) < 0.05;
  const toggle = () => {
    setOpen(!open);
    setAngle(GOLDEN_ANGLE);
  };
  const fade = `transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`;

  return (
    <section className="relative overflow-hidden lg:min-h-[max(100svh,680px)]">
      <div className="absolute inset-0 hidden lg:block">
        <FlowerArt shape="wide" className="absolute inset-0" eager>
          <SeedMath shape="wide" angle={angle} count={count} className={fade} />
        </FlowerArt>
        {/* Shade under the menu, and a soft lower edge that joins the wall. */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(21_17_5/0.5)_28%,transparent_48%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(21_17_5/0.72),transparent_17%,transparent_80%,rgb(21_17_5/0.8))]" />
      </div>

      <div className="relative mx-auto flex max-w-[1500px] flex-col px-5 pt-28 sm:px-10 lg:min-h-[max(100svh,680px)] lg:justify-center lg:pb-10 lg:pt-24">
        <div className="lg:max-w-[46%]">
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted">An interactive science laboratory</p>
          <h1 className="mt-5 text-[clamp(2.75rem,12.4vw,4.5rem)] leading-[0.95] lg:text-[clamp(4rem,5.9vw,6.75rem)]">
            Write the code.
            <br />
            See the physics.
            <br />
            <em>Question the AI.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/90">Explore the mathematics behind motion, build scientific models and discover when convincing answers are wrong.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {/* Plain links: the lab is a separate document, not an app route. */}
            <a href="/gravity.html#blind" className={`group ${primaryAction}`}>
              Challenge the AI <span className="ml-2 transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </a>
            <a href="/gravity.html" className={secondaryAction}>
              Explore the laboratory
            </a>
          </div>
          <p className="mt-6 hidden text-sm text-muted lg:block">
            Press <kbd className="rounded border border-line bg-paper/60 px-2 py-0.5 font-mono text-ink">L</kbd> to log in, or{" "}
            <Link href="/dsa" className="text-ink underline decoration-action underline-offset-4 hover:text-link">
              learn to code
            </Link>{" "}
            from your first loop.
          </p>
        </div>
      </div>

      {/* On a phone the flower follows the words, and its wall fades into the page. */}
      <FlowerArt shape="tall" className="relative mt-8 aspect-[11/12] w-full sm:aspect-[11/10] lg:hidden" style={{ maskImage: "linear-gradient(transparent, black 22%, black 84%, transparent)" }}>
        <SeedMath shape="tall" angle={angle} count={count} className={fade} />
      </FlowerArt>

      <div className="relative px-5 pb-10 sm:px-10 lg:absolute lg:bottom-9 lg:right-10 lg:w-[23rem] lg:p-0" data-testid="seed-rule">
        <div className="sheet mx-auto max-w-xl border border-line px-4 py-2">
          <button type="button" aria-expanded={open} onClick={toggle} className="flex min-h-[44px] w-full items-center justify-between gap-4 text-left font-medium hover:text-link">
            <span>{open ? "Hide the mathematics" : "See the mathematics in the flower"}</span>
            <span className="font-heading text-2xl leading-none text-link" aria-hidden="true">{open ? "−" : "φ"}</span>
          </button>
          {open && (
            <div className="mt-2 border-t border-line pt-3">
              <p className="font-heading text-xl italic">Seed n: angle n × {angle.toFixed(1)}°, distance c√n</p>
              <label htmlFor="seed-angle" className="mt-3 block text-sm text-muted">Turn between one seed and the next</label>
              <input id="seed-angle" type="range" min={134} max={141} step={0.1} value={Number(angle.toFixed(1))} onChange={(event) => setAngle(event.target.value === "137.5" ? GOLDEN_ANGLE : Number(event.target.value))} className="h-9 w-full cursor-pointer accent-link" />
              <p className="min-h-[2.6em] text-sm text-ink" role="status">
                {golden ? "At 137.5°, the golden angle, no gap opens. Real sunflowers grow close to it." : "Now the seeds line up in arms, with gaps between them."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Hero;
