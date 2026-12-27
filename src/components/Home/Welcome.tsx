import Head from "next/head";
import React, { useEffect, useRef, useState } from "react";
import { quillOn, quillSrc } from "@/phi/quill";

const SEEN = "phycode-welcomed";
/** It stays at least this long, so that one line can be read, and it is gone this long after the page was asked for. The style sheet ends it as well if no script runs. */
const LEAST = 1100;
const MOST = 5000;

/** Runs before the first picture: this visit has seen it already, so it does not come again. */
const FIRST = `try{document.documentElement.dataset.welcome=sessionStorage.getItem("${SEEN}")?"no":"yes"}catch(e){document.documentElement.dataset.welcome="no"}`;

/**
 * Phi says hello while the home page really loads: the letters, the page, then the Earth. A press or a key goes straight to the page,
 * which is already there behind it. It comes once per visit, and not when somebody walks back to the home page.
 */
const Welcome: React.FC = () => {
  // Only a page that came from the server has the mark on it. Somebody who walks here from another page never waits.
  const [here, setHere] = useState(() => quillOn() && (typeof document === "undefined" || Boolean(document.documentElement.dataset.welcome)));
  const [done, setDone] = useState(0);
  const [leaves, setLeaves] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!here) return;
    if (root.dataset.welcome !== "yes") return setHere(false);
    const began = performance.now();
    let letters = false, over = false;
    const timers: number[] = [];
    document.fonts?.ready.then(() => (letters = true), () => (letters = true));
    const leave = () => {
      if (over) return;
      over = true;
      clearInterval(look);
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {}
      setLeaves(true);
      timers.push(window.setTimeout(() => ((root.dataset.welcome = "no"), setHere(false)), 450));
    };
    const look = window.setInterval(() => {
      const page = document.readyState === "complete";
      const earth = Boolean(document.querySelector('[data-testid="view-3d"][data-ready="true"], [data-testid="escape-2d"]')) || (page && !document.getElementById("hero"));
      const ready = [letters || !document.fonts, page, earth].filter(Boolean).length;
      setDone(ready);
      const time = performance.now() - began;
      if ((ready === 3 && time > LEAST) || performance.now() > MOST) leave();
    }, 80);
    const key = () => leave();
    addEventListener("keydown", key);
    addEventListener("wheel", key, { passive: true });
    const cover = box.current;
    cover?.addEventListener("pointerdown", key);
    return () => {
      clearInterval(look);
      timers.forEach(clearTimeout);
      removeEventListener("keydown", key);
      removeEventListener("wheel", key);
      cover?.removeEventListener("pointerdown", key);
    };
    // Once, for this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!here) return null;
  return (
    <>
      <Head>
        <link rel="preload" as="image" href={quillSrc("delighted")} key="welcome" />
      </Head>
      <script dangerouslySetInnerHTML={{ __html: FIRST }} />
      <div ref={box} aria-hidden="true" data-testid="welcome" data-leaves={leaves} className="welcome fixed inset-0 z-[120] flex flex-col items-center justify-center gap-5 bg-[radial-gradient(ellipse_at_50%_62%,#2c2a12,#12130a_58%,#090a06)] px-6 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={quillSrc("delighted")} alt="" width={210} height={210} className="welcome-phi h-[min(210px,34svh)] w-auto" />
        <p className="font-heading text-[clamp(1.9rem,5vw,3rem)] leading-tight text-ink">Hello! Good to see you.</p>
        <p className="text-lg text-muted">I&apos;m just switching on the stars.</p>
        <div className="h-1 w-44 overflow-hidden rounded-full bg-ink/15">
          <div className="h-full origin-left rounded-full bg-action transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${(done + 0.4) / 3.4})` }} />
        </div>
      </div>
    </>
  );
};

export default Welcome;
