import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import FlowerArt from "./FlowerArt";
import { GOLDEN_ANGLE } from "./phyllotaxis";
import SeedMath, { SEEDS } from "./SeedMath";
import MissionLoop from "./MissionLoop";

const GROW_MS = 1800;

/** The opening page: a painted sunflower that shows the rule its seeds follow, and lets the reader change it. */
const Hero: React.FC<{ second?: boolean }> = ({ second = false }) => {
  /** Lower on a page that opens with something else, it keeps the flower and leaves the buttons out. */
  const Title = second ? "h2" : "h1";
  const reduced = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLButtonElement>(null);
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
  const explore = () => {
    setOpen(true);
    setAngle(GOLDEN_ANGLE);
    panel.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
    control.current?.focus({ preventScroll: true });
  };
  const fade = `transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`;

  return (
    <section className="relative overflow-hidden lg:min-h-[max(100svh,680px)]">
      <div className="absolute inset-0 hidden [mask-image:linear-gradient(black_78%,transparent)] lg:block">
        <FlowerArt shape="wide" className="absolute inset-0" eager={!second}>
          <SeedMath shape="wide" angle={angle} count={count} className={fade} />
        </FlowerArt>
        {/* Shade under the menu, and the picture fades into the wall below. */}
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgb(22_22_11/0.5)_28%,transparent_48%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(22_22_11/0.72),transparent_17%)]" />
      </div>

      <div className="relative flex flex-col px-5 pt-28 sm:px-10 xl:px-14 lg:min-h-[max(100svh,680px)] lg:justify-center lg:pb-10 lg:pt-24">
        <div className="lg:max-w-[46%]">
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-muted">The mathematics of nature</p>
          <Title className="mt-5 text-[clamp(4rem,18.5vw,7rem)] leading-[0.86] lg:text-[clamp(5rem,7.4vw,8.5rem)]">
            Code the <em className="block">universe.</em>
          </Title>
          <p className="mt-6 max-w-md font-heading text-3xl leading-tight text-ink">Write one function. Watch the real world obey it.</p>
          <p className="mt-3 max-w-md text-lg leading-relaxed text-ink/90">Coding problems taken from physics. Passed or failed is not enough: see your code fly, fall or float, and find out why.</p>
          {!second && (<>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/mission/escape-from-earth" className={primaryAction} data-testid="first-mission">
              Try the Mission
            </Link>
            <Link href="/mission/escape-from-earth?demo=1" className="underline decoration-action underline-offset-4 hover:text-link" data-testid="guided-demo">
              Guided demo, with example progress
            </Link>
          </div>
          <p className="mt-4 max-w-md text-sm text-muted">
            No account needed. The mission takes about 30 to 45 minutes (an estimate).{" "}
            <Link href="/experiment" className="underline decoration-action underline-offset-4 hover:text-link">
              Explore the laboratory
            </Link>{" "}
            or{" "}
            <button type="button" className="underline decoration-action underline-offset-4 hover:text-link" onClick={explore}>
              the sunflower
            </button>
            .
          </p>
          <MissionLoop />
          </>)}
          <p className="mt-6 hidden text-sm text-muted lg:block">
            Press <kbd className="rounded border border-line bg-paper/60 px-2 py-0.5 font-mono text-ink">L</kbd> to log in, or{" "}
            <Link href="/learn/gravitation/inverse-square" className="text-ink underline decoration-action underline-offset-4 hover:text-link">
              start with gravity
            </Link>
            .
          </p>
        </div>
      </div>

      {/* On a phone the flower follows the words, and its wall fades into the page. */}
      <FlowerArt shape="tall" className="relative mt-8 aspect-[11/12] w-full sm:aspect-[11/10] lg:hidden" style={{ maskImage: "linear-gradient(transparent, black 22%, black 84%, transparent)" }}>
        <SeedMath shape="tall" angle={angle} count={count} className={fade} />
      </FlowerArt>

      <div className="relative px-5 pb-10 sm:px-10 lg:absolute lg:bottom-4 lg:right-10 lg:w-[23rem] xl:right-14 lg:p-0" data-testid="seed-rule" ref={panel}>
        <div className="sheet mx-auto max-w-xl border border-line px-4 pb-2 pt-3">
          <p className="flex items-baseline justify-between gap-4 border-b border-line pb-2 text-sm text-muted">
            <span className="text-sm font-medium text-ink">Fig. 1, Phyllotaxis</span>
            <span>
              Golden angle <span className="whitespace-nowrap font-mono text-ink">{GOLDEN_ANGLE.toFixed(6)}°</span>
            </span>
          </p>
          <button ref={control} type="button" aria-expanded={open} onClick={toggle} className="flex min-h-[44px] w-full items-center justify-between gap-4 text-left font-medium hover:text-link">
            <span>{open ? "Hide the mathematics" : "See the mathematics in the flower"}</span>
            <span className="font-heading text-2xl leading-none text-link" aria-hidden="true">{open ? "−" : "φ"}</span>
          </button>
          {open && (
            <div className="mt-2 border-t border-line pt-3">
              <p className="font-mono text-sm">Seed n: angle n × {angle === GOLDEN_ANGLE ? angle.toFixed(6) : angle.toFixed(1)}°, distance c√n</p>
              <label htmlFor="seed-angle" className="mt-3 block text-sm text-muted">Turn between one seed and the next</label>
              <input id="seed-angle" type="range" min={134} max={141} step={0.1} value={Number(angle.toFixed(1))} onChange={(event) => setAngle(Number(event.target.value))} className="h-9 w-full cursor-pointer accent-link" />
              <p className="min-h-[4em] text-sm text-ink" role="status">
                {golden ? "Near the golden angle, successive seeds spread remarkably evenly. Change the angle to see spirals and gaps appear." : "Now the seeds line up in arms, with gaps between them."}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default Hero;
