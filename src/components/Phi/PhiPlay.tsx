import { useRouter } from "next/router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { beside, birdSize, follow, inside, lean, lengthOf, loop, nibOf, resting, THROW, type Bird, type Point, type Room } from "@/phi/play";
import { t, type Lang, type T } from "@/phi/words";
import PhiAvatar from "./PhiAvatar";
import { usePhiState, useQuill } from "./PhiProvider";

const FROM = "phycode-phi-from";
const BIG = "min-h-[48px] rounded-full border px-5 py-2 text-lg font-medium transition-colors";
const ARROW = "flex h-12 w-11 sm:w-12 items-center justify-center rounded border border-[#8D824F]/80 text-xl text-ink hover:border-link hover:text-link";
/** A path shorter than this was a slip of the finger, no play. */
const ENOUGH = 40;
const STEP = 56;
const dots = (path: Point[]) => path.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

/** The one game: catch the spark. It lives inside this box. It starts nothing, saves nothing and changes nothing on the page behind it. */
const PhiPlay: React.FC<{ language: Lang; back: () => void }> = ({ language, back }) => {
  const word = (x: T) => (language === "bn" && x.bn ? x.bn : x.en);
  const { go, close, context } = usePhiState();
  const quill = useQuill();
  const router = useRouter();
  const [still, setStill] = useState(quill.quiet);
  const [phase, setPhase] = useState<"wait" | "moves" | "done">("wait");
  const [room, setRoom] = useState<Room | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const spark = useRef<HTMLButtonElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const bright = useRef<SVGPolylineElement>(null);
  const faint = useRef<SVGPolylineElement>(null);
  const now = useRef({ room: null as Room | null, spark: { x: 0, y: 0 }, bird: { x: 0, y: 0, vx: 0, vy: 0 } as Bird, path: [] as (Point & { at: number })[], frame: 0, last: 0, held: null as number | null, grip: { x: 0, y: 0 }, fly: null as { from: Point; at: number } | null, quiet: 0 });

  const put = useCallback(() => {
    const { bird, spark: s, room: r, path } = now.current;
    if (!r || !body.current || !spark.current) return;
    const turn = still ? 0 : lean(bird);
    const size = birdSize(r);
    body.current.style.transform = `translate(${bird.x - size / 2}px, ${bird.y - size / 2}px) rotate(${turn.toFixed(1)}deg)`;
    spark.current.style.transform = `translate(${s.x - 28}px, ${s.y - 28}px)`;
    const recent = performance.now() - 1600;
    bright.current?.setAttribute("points", dots(still ? path : path.filter((p) => p.at > recent)));
    faint.current?.setAttribute("points", dots(path));
  }, [still]);
  const settle = useCallback(() => {
    const n = now.current;
    n.held = null;
    n.fly = null;
    setPhase(lengthOf(n.path) > ENOUGH ? "done" : "wait");
  }, []);
  /** The finished picture at once, for people who want no motion. */
  const jump = useCallback((points: Point[]) => {
    const n = now.current;
    if (!n.room) return;
    for (const p of points) n.path.push({ ...nibOf(beside(p, n.room), n.room), at: performance.now() });
    n.bird = { ...beside(n.spark, n.room), vx: 0, vy: 0 };
    put();
  }, [put]);
  const wake = useCallback(() => {
    const n = now.current;
    if (n.frame || !n.room) return;
    n.last = performance.now();
    const draw = (time: number) => {
      const r = n.room!;
      const dt = Math.max(0, (time - n.last) / 1000);
      n.last = time;
      if (n.fly) {
        const k = Math.min(1, Math.max(0, (time - n.fly.at) / 2600));
        n.spark = loop(n.fly.from, r, k);
        if (k === 1) settle();
      }
      const goal = beside(n.spark, r);
      n.bird = follow(n.bird, goal, dt, r);
      const nib = nibOf(n.bird, r, lean(n.bird));
      const end = n.path[n.path.length - 1];
      if (!end || Math.hypot(nib.x - end.x, nib.y - end.y) > 2) n.path.push({ ...nib, at: time });
      if (n.path.length > 900) n.path.shift();
      put();
      const busy = n.held !== null || n.fly || !resting(n.bird, goal) || time - (n.path[n.path.length - 1]?.at ?? 0) < 1700;
      n.frame = busy ? requestAnimationFrame(draw) : 0;
    };
    n.frame = requestAnimationFrame(draw);
  }, [put, settle]);
  const start = useCallback(() => {
    const n = now.current;
    window.clearTimeout(n.quiet);
    n.path = [];
    n.fly = null;
    n.held = null;
    if (n.room) {
      n.spark = { x: n.room.width * 0.62, y: n.room.height * 0.62 };
      n.bird = { ...beside(n.spark, n.room), vx: 0, vy: 0 };
    }
    setPhase("wait");
    put();
  }, [put]);

  useEffect(() => {
    const wish = window.matchMedia("(prefers-reduced-motion: reduce)");
    const look = () => setStill(wish.matches || quill.quiet);
    look();
    wish.addEventListener("change", look);
    return () => wish.removeEventListener("change", look);
  }, [quill.quiet]);
  useEffect(() => {
    const box = stage.current!;
    const measure = () => {
      const next = { width: box.clientWidth, height: box.clientHeight };
      const before = now.current.room;
      now.current.room = next;
      setRoom(next);
      if (!before) return start();
      if (before.width === next.width && before.height === next.height) return;
      // The phone was turned: everything stays inside.
      now.current.spark = inside(now.current.spark, next);
      now.current.bird = { ...beside(now.current.spark, next), vx: 0, vy: 0 };
      if (before.width !== next.width) now.current.path = [];
      put();
    };
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(box);
    return () => sizes.disconnect();
  }, [put, start]);
  // The picture has its size only after the first drawing of the page.
  useEffect(put, [put, room, phase]);
  // Whatever takes the pointer away, also another window, ends the drag. Nothing goes on after the stage is closed.
  useEffect(() => {
    const n = now.current;
    const leave = () => n.held !== null && settle();
    window.addEventListener("blur", leave);
    document.addEventListener("visibilitychange", leave);
    return () => {
      window.removeEventListener("blur", leave);
      document.removeEventListener("visibilitychange", leave);
      cancelAnimationFrame(n.frame);
      n.frame = 0;
      window.clearTimeout(n.quiet);
    };
  }, [settle]);

  const down = (event: React.PointerEvent<HTMLButtonElement>) => {
    const n = now.current;
    if (!n.room || n.held !== null || event.button > 0) return;
    const box = stage.current!.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(n.quiet);
    if (phase === "done") n.path = [];
    n.fly = null;
    n.held = event.pointerId;
    n.grip = { x: event.clientX - box.left - n.spark.x, y: event.clientY - box.top - n.spark.y };
    setPhase("moves");
    if (!still) wake();
  };
  const move = (event: React.PointerEvent) => {
    const n = now.current;
    if (n.held !== event.pointerId || !n.room) return;
    const box = stage.current!.getBoundingClientRect();
    n.spark = inside({ x: event.clientX - box.left - n.grip.x, y: event.clientY - box.top - n.grip.y }, n.room);
    if (still) jump([n.spark]);
  };
  const up = (event: React.PointerEvent) => now.current.held === event.pointerId && settle();
  /** One step for the arrow keys and the four buttons. A short pause after the last step ends the move. */
  const step = (dx: number, dy: number) => {
    const n = now.current;
    if (!n.room) return;
    window.clearTimeout(n.quiet);
    if (phase === "done") n.path = [];
    n.fly = null;
    const from = n.spark;
    n.spark = inside({ x: from.x + dx * STEP, y: from.y + dy * STEP }, n.room);
    setPhase("moves");
    if (still) jump([from, n.spark]);
    else wake();
    n.quiet = window.setTimeout(settle, still ? 500 : 1100);
  };
  const fly = () => {
    const n = now.current;
    if (!n.room) return;
    window.clearTimeout(n.quiet);
    n.path = [];
    n.held = null;
    const from = { x: n.room.width * 0.3, y: n.room.height * 0.68 };
    if (still) {
      const points = Array.from({ length: 40 }, (_, i) => loop(from, n.room!, i / 39));
      n.spark = points[39];
      jump(points);
      return settle();
    }
    n.spark = from;
    n.fly = { from, at: performance.now() };
    setPhase("moves");
    wake();
  };
  const keys = (event: React.KeyboardEvent) => {
    const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!by) return;
    event.preventDefault();
    step(by[0], by[1]);
  };
  const toThrow = () => {
    if (router.asPath.split(/[?#]/)[0] !== THROW)
      try {
        sessionStorage.setItem(FROM, router.asPath);
      } catch {}
    go(THROW);
    // The lab needs the whole page. With unsaved work the panel stays, because it asks first.
    if (!context.unsaved) close();
  };
  const size = room ? birdSize(room) : 120;
  const whole = useRef<HTMLElement>(null);
  const next = useRef<HTMLDivElement>(null);
  // The instruction is seen first, and on a small phone the three ways on are seen when the line is finished.
  useEffect(() => void whole.current?.scrollIntoView({ block: "start" }), []);
  useEffect(() => {
    if (phase === "done") next.current?.scrollIntoView({ block: "nearest" });
  }, [phase]);
  return (
    <section ref={whole} aria-label={word(t("Play with Phi", "ফাই এর সাথে খেলো"))} className="flex min-h-full flex-col gap-3" data-testid="phi-play-panel" data-phase={phase}>
      <p className="text-xl leading-snug" id="spark-help">{word(still ? t("Move the spark. I draw your line.", "আলোটা সরাও। আমি তোমার রেখা আঁকি।") : t("Drag the spark. Watch my feather.", "আলোটা টানো। আমার পালক দেখো।"))}</p>
      <div ref={stage} className={`relative min-h-[230px] max-[359px]:min-h-[180px] flex-1 overflow-hidden rounded-lg border border-line bg-[radial-gradient(120%_90%_at_50%_100%,#1d3b3c_0%,#10201f_45%,#0a0d0c_100%)] ${still ? "[&_*]:!transition-none" : ""}`} data-testid="phi-stage">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          <polyline ref={faint} fill="none" stroke="#f2c84b" strokeOpacity={phase === "done" ? 0.55 : 0.14} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" data-testid="phi-line" />
          <polyline ref={bright} fill="none" stroke="#ffd76a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div ref={body} className="pointer-events-none absolute left-0 top-0" style={{ width: size, height: size }} data-testid="phi-bird">
          <PhiAvatar pose={phase === "wait" ? "ready" : "curious"} place="figure" size={size} reducedMotion={still} />
        </div>
        <button
          ref={spark}
          type="button"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
          onKeyDown={keys}
          aria-label={word(t("Golden spark. Drag it, or move it with the arrow keys", "সোনালি আলো। টানো, অথবা তীর চিহ্নের বোতামে সরাও"))}
          className="absolute left-0 top-0 flex h-14 w-14 cursor-grab touch-none items-center justify-center rounded-full active:cursor-grabbing"
          data-testid="phi-spark"
        >
          <span aria-hidden="true" className="h-5 w-5 rounded-full bg-[#ffe08a] shadow-[0_0_10px_4px_rgb(255_201_74/0.75),0_0_34px_14px_rgb(255_176_40/0.35)]" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={fly} className={`${BIG} max-sm:px-3.5 max-sm:text-base border-[#8D824F]/80 hover:border-link hover:text-link`} data-testid="phi-fly">{word(t("Fly the spark", "আলোটা ওড়াও"))}</button>
        <span role="group" aria-label={word(t("Move the spark", "আলোটা সরাও"))} className="flex gap-1">
          {([["left", "←", -1, 0, t("Left", "বামে")], ["up", "↑", 0, -1, t("Up", "ওপরে")], ["down", "↓", 0, 1, t("Down", "নিচে")], ["right", "→", 1, 0, t("Right", "ডানে")]] as const).map(([id, sign, dx, dy, name]) => (
            <button key={id} type="button" aria-label={word(name)} onClick={() => step(dx, dy)} className={ARROW} data-testid={`phi-${id}`}><span aria-hidden="true">{sign}</span></button>
          ))}
        </span>
      </div>
      {/* The place is kept free from the start, so that the stage never changes its size under a finger. */}
      <div ref={next} className="min-h-[9rem] space-y-3">
      <div role="status" className="text-lg leading-snug">
        {phase === "done" && <p data-testid="phi-drew">{word(t("You drew a path. Can you land a ball on that target?", "তুমি একটা পথ আঁকলে। একটা বল কি ঠিক ওখানে ফেলতে পারবে?"))} <span className="text-muted">{word(t("Your line follows your hand. A real ball follows gravity.", "তোমার রেখা চলে হাতের টানে। আসল বল চলে মহাকর্ষে।"))}</span></p>}
      </div>
      {phase === "done" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={toThrow} className={`${BIG} border-link bg-link text-onAction`} data-testid="phi-throw">{word(t("Try a real throw", "সত্যিকারের একটা নিক্ষেপ করো"))}</button>
          <button type="button" onClick={start} className={`${BIG} border-[#8D824F]/80 hover:border-link hover:text-link`} data-testid="phi-again">{word(t("Play again", "আবার খেলো"))}</button>
        </div>
      )}
      </div>
      <button type="button" onClick={back} className="min-h-[44px] self-start text-lg text-link underline underline-offset-4" data-testid="phi-back">{word(t("Back to my question", "আমার প্রশ্নে ফিরে যাই"))}</button>
    </section>
  );
};
export default PhiPlay;

/** On the page of the real throw: the way back to where the game was opened. */
export const PhiReturn: React.FC<{ className?: string }> = ({ className = "" }) => {
  const router = useRouter();
  const [from, setFrom] = useState<string | null>(null);
  useEffect(() => {
    try {
      const kept = sessionStorage.getItem(FROM);
      if (router.asPath.split(/[?#]/)[0] === THROW && kept && /^\/(?!\/)/.test(kept)) setFrom(kept);
    } catch {}
  }, [router.asPath]);
  if (!from) return null;
  const leave = () => {
    try {
      sessionStorage.removeItem(FROM);
    } catch {}
    void router.push(from);
  };
  return <button type="button" onClick={leave} className={`min-h-[44px] items-center text-sm font-semibold text-link underline underline-offset-4 ${className}`} data-testid="phi-return">Back to where you were</button>;
};
