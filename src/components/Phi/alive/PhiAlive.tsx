import React, { useCallback, useEffect, useRef, useState } from "react";
import { ACTS, ALONE, calling, catches, jumpOn, leapTo, PLANETS, reactionTo, roam, PUSH, SAYS, sayFor, swing, TALL, wantsCode, wordsAt, type Act, type Emotion, type Part, type Planet, type Say } from "@/phi/alive";
import { playChirp, type Chirp } from "@/phi/chirp";
import { hush, prime, remark, speech, stop, voice } from "@/phi/voice";
import { casual, type Casual } from "@/phi/chat";
import { quillSrc } from "@/phi/quill";
import { t, type Lang, type T } from "@/phi/words";
import { usePhi, usePhiState, useQuill } from "../PhiProvider";
import VoiceButton from "../Voice";
import { Body, calm, ROOM } from "./body";

/**
 * Phi on the page itself. Small and quiet in its corner; after a tap it comes forward and can be touched, pulled, carried and dropped.
 * It lies over the page and changes nothing in it: the page scrolls, and every button outside the bird stays reachable.
 */
const word = (text: T, language: Lang) => (language === "en" || !text.bn ? text.en : text.bn);
const NAP = 50;
/** A small sound that is not a word: only with the voice switched on, and never over a sentence. */
const chirp = (name: Chirp) => void (voice.now().on && !voice.now().speaking && playChirp(name));
/** The middle of the body, above its feet, in its own heights. */
const MIDDLE = 1.27 / 4.4;
const KEYS: Record<string, Part> = { Enter: "head", " ": "head", ArrowUp: "feather", ArrowLeft: "tail", ArrowRight: "wing", ArrowDown: "belly" };
const PYTHON: Casual["offers"] = [{ label: t("How long does a fall take?", "পড়তে কত সময় লাগে?"), href: "/solve/fall-time" }];
const LAB = "/experiment/projectile";
const TWO: Casual["offers"] = [{ label: t("Throw it two ways", "দুইভাবে ছোড়ো"), href: LAB }];
/** Where the picture of the highest point stands beside Phi, in its own heights. */
const SIDE: Record<Planet, number> = { earth: 0.95, moon: 0, mars: 0.95 };
const PLACES: Planet[] = ["earth", "moon", "mars"];
const STARS = "radial-gradient(1.5px 1.5px at 18% 22%,#fff,transparent),radial-gradient(1px 1px at 33% 41%,#fff,transparent),radial-gradient(1.5px 1.5px at 61% 14%,#fff,transparent),radial-gradient(1px 1px at 74% 36%,#fff,transparent),radial-gradient(1px 1px at 47% 9%,#fff,transparent),radial-gradient(1.5px 1.5px at 84% 19%,#fff,transparent),radial-gradient(1px 1px at 9% 58%,#fff,transparent),radial-gradient(1px 1px at 92% 55%,#fff,transparent)";
/** What is around it while it plays: the page, dimmed, in the light of the place. A picture only: the numbers come from the physics engine. */
const SKY: Record<Planet, string> = {
  earth: "radial-gradient(60% 55% at 50% 72%,rgb(74 66 28/0.72),rgb(14 16 8/0.93) 78%)",
  moon: `${STARS},linear-gradient(rgb(4 5 9/0.95),rgb(16 18 26/0.94))`,
  mars: "linear-gradient(rgb(44 26 22/0.95),rgb(120 76 54/0.94))",
};
const GROUND: Record<Planet, string> = {
  earth: "radial-gradient(38% 60% at 50% 0,rgb(214 178 84/0.34),transparent),linear-gradient(#3b4122,#191c0e 70%)",
  moon: "radial-gradient(4.5% 11% at 34% 24%,#737276 0 62%,#d0cfca 74%,transparent 90%),radial-gradient(3% 8% at 64% 16%,#7d7c80 0 60%,#d0cfca 74%,transparent 92%),radial-gradient(6% 12% at 59% 52%,#6b6a6e 0 64%,#b9b8b4 76%,transparent 90%),radial-gradient(3% 8% at 43% 62%,#6f6e72 0 60%,transparent 90%),linear-gradient(#c4c3be,#6d6c6b 60%,#3a3a3c)",
  mars: "radial-gradient(3% 9% at 33% 30%,#7c3d22 0 60%,transparent 88%),radial-gradient(4.5% 11% at 66% 22%,#8c4527 0 60%,#d68a5e 76%,transparent 90%),radial-gradient(4% 9% at 57% 56%,#7c3d22 0 62%,transparent 90%),linear-gradient(#c67448,#6e3820 65%,#3e2015)",
};
const BUTTON = "min-h-[44px] rounded-full border border-line bg-surface/95 px-3.5 text-base font-medium hover:border-link hover:text-link";

interface Props {
  dock: React.RefObject<HTMLButtonElement>;
  language: Lang;
  left: boolean;
  /** Where the page leaves room for the small one. */
  up: number;
  tucked: boolean;
  ask: () => void;
  failed: () => void;
}

export default function PhiAlive({ dock, language, left, up, tucked, ask, failed }: Props) {
  const { quiet } = useQuill();
  const { go } = usePhiState();
  const { ask: question } = usePhi();
  const world = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const zone = useRef<SVGSVGElement>(null);
  const cloud = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState<T | null>(null);
  const [planet, setPlanet] = useState<Planet>("earth");
  const root = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  const ember = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const [explains, setExplains] = useState(false);
  const [glows, setGlows] = useState(false);
  const [talks, setTalks] = useState(false);
  const [words, setWords] = useState("");
  const [offers, setOffers] = useState<Casual["offers"]>([]);
  const turns = useRef(0);
  const jumps = useRef(0);
  const soon = useRef<ReturnType<typeof setTimeout>>();
  /** One thing at a time: a new touch or a new sentence cancels what Phi was about to say. */
  const later = useCallback((what: () => void, ms: number) => {
    clearTimeout(soon.current);
    soon.current = setTimeout(what, ms);
  }, []);
  const forwards = useRef<() => void>(() => {});
  /** How high it went, on each planet, as lines behind it: where, and how high above the ground, in heights of Phi. */
  const [marks, setMarks] = useState<{ planet: Planet; up: number }[]>([]);
  const far = marks.length > 0;
  const live = useRef({ near, up, tucked, left, quiet, planet, language, far, talks });
  live.current = { near, up, tucked, left, quiet, planet, language, far, talks };
  const hands = useRef<{ touch: (part: Part, side?: number) => void; jump: () => void; act: (name: Act) => void; sleep: () => void; wake: () => void; spark: () => void; down: (e: React.PointerEvent) => void; grab: (e: React.PointerEvent) => void } | null>(null);
  const counts = useRef<Partial<Record<Say, number>>>({});
  const gone = useRef<ReturnType<typeof setTimeout>>();

  const tell = useCallback((text: T) => {
    setLine((old) => (old && hush(old.en), text));
    stop();
    remark(text.en);
    clearTimeout(gone.current);
    gone.current = setTimeout(() => setLine(null), 2600 + text.en.length * 45);
  }, []);
  const say = useCallback((key: Say, always = false) => {
    const n = counts.current[key] ?? 0;
    counts.current[key] = n + 1;
    const text = sayFor(key, n) ?? (always ? SAYS[key][n % SAYS[key].length] : null);
    if (text) tell(text);
  }, [tell]);

  useEffect(() => {
    // A new canvas each time: a drawing context that was given back cannot be used again.
    const el = document.createElement("canvas");
    el.dataset.testid = "phi-alive";
    el.className = "pointer-events-none absolute left-0 top-0";
    world.current!.append(el);
    let body: Body;
    try {
      body = new Body(el);
    } catch (error) {
      console.warn("The living Phi needs 3D, so the page shows the flat one.", error);
      el.remove();
      return failed();
    }
    let dead = false, frame = 0, last = 0, drawn = 0;
    const still = () => live.current.quiet || matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Its place on the screen: the point between its feet, and its height, in pixels.
    const p = { x: 0, y: 0, vx: 0, vy: 0, tall: 0, home: null as number | null };
    let state: "stand" | "held" | "fall" | "jump" | "hop" = "stand";
    let act: { name: Act; from: number; side: number } | null = null;
    let turned = { angle: 0, turn: 0 }, grip = { x: 0, y: 0 }, pivot = { x: 0, y: 0, vx: 0, vy: 0 }, alone = 7, fellFrom = 0, bounced = false;
    let mood: { emotion: Emotion; until: number } = { emotion: "neutral", until: 0 };
    let now = 0, touched = 0, blink = 2, glance = 4, tired = 0, asleep = false, excited = 0;
    let look = { x: 0, y: 0 }, mouse: { x: number; y: number; at: number } | null = null;
    let leap: { planet: Planet; from: number; crouch: number; floor: number; said: boolean; words: number | null } | null = null;
    let row: { part: Part; times: number; at: number } | null = null, talked = -9, paused = false, twitch = 9;
    let lately: Act | null = null;
    let base = 0;
    let squash = 1, impact = 0, sizeNow = 0;
    let spark: { from: number; mode: "leaves" | "roams" | "finger" | "caught" | "home"; at: number; x: number; y: number; id: number; tries: number; cx: number } | null = null;
    /** The next move of the chase: when, and for a leap how high. */
    let next = { at: 0, leap: 0, vx: 0, works: false, crouch: false };
    const taps: number[] = [];
    interface Hold { id: number; part: Part; x: number; y: number; at: number; dx: number; dy: number; moved: number; path: number; said: boolean; mode: "press" | "stroke" | "pull" | "carry"; feet: { x: number; y: number }; heading: number | null; turned: number }
    let hold: Hold | null = null;

    const aims = () => {
      const { near, up, tucked, left, far } = live.current;
      const [w, h] = [document.documentElement.clientWidth, innerHeight];
      const phone = w < 640;
      const floor = h - (near ? Math.max(118, (bar.current?.offsetHeight ?? 60) + 46) : 16 + up);
      // For a jump the camera goes back, as far on every planet, so that the highest one fits into the picture.
      // With no free place beside the page it stands small at the edge, but always whole.
      const aside = tucked && !near;
      const wide = near ? Math.min(phone ? 270 : 350, h * 0.42) : aside ? 46 : phone ? 76 : 104;
      const tall = near && (far || leap) ? Math.min(wide, (floor - (phone ? 138 : 82)) / (1.02 + jumpOn("moon").height / TALL)) : wide;
      const edge = tall * 0.52 + (aside ? 6 : 10);
      const middle = near ? w / 2 : left ? edge : w - edge;
      return { tall, x: near && p.home !== null ? Math.max(tall * 0.45, Math.min(w - tall * 0.45, p.home)) : middle, floor, w, h };
    };
    const start = (name: Act, side = 1) => (act = { name, from: now, side });
    const feel = (emotion: Emotion, seconds: number) => (mood = { emotion, until: now + seconds });
    const awake = () => {
      touched = now;
      if (!asleep) return false;
      asleep = false;
      start("wake");
      say("wake", true);
      return true;
    };
    const jump = () => {
      if (state !== "stand" || awake()) return;
      const { planet } = live.current;
      stop();
      act = null;
      p.home = null;
      const mine = (leap = { planet, from: 0, crouch: now, floor: aims().floor, said: false, words: null as number | null });
      // The sentence for the air is fetched while it still stands, and its length says when it has to begin.
      if (planet === "moon") {
        const { time } = jumpOn(planet);
        mine.words = wordsAt(time, 2);
        void prime(SAYS.moon[0].en).then((long) => long && (mine.words = wordsAt(time, long)));
        void prime(SAYS.why[0].en);
      }
      state = "jump";
      if (still()) (leap = null), (state = "stand"), landed(planet);
    };
    const landed = (planet: Planet) => {
      // Sent back to its corner in the middle of a jump, it comes down without a word.
      if (!live.current.near) return;
      const up = jumpOn(planet).height / TALL;
      setMarks((old) => [...old.filter((m) => m.planet !== planet), { planet, up }]);
      setOffers([]);
      jumps.current++;
      if (planet === "earth") say("earth", true);
      else if (planet === "mars") say("mars", true);
      chirp("land");
      if (planet === "moon") setLine(null);
      later(() => say(jumps.current > 1 ? "why" : "invite", true), planet === "moon" ? 900 : 2300);
    };
    const release = () => {
      if (still() || spark || !live.current.near) return;
      if (asleep) return void awake();
      const tip = body.place(0, 1.6, 0, "QuillCrest");
      const box = el.getBoundingClientRect();
      p.home ??= aims().x;
      spark = { from: now, mode: "leaves", at: now, x: box.left + tip.x * box.width, y: box.top + tip.y * box.height, id: -1, tries: 0, cx: 0 };
      next = { at: now + 1.7, leap: 0, vx: 0, works: false, crouch: false };
      setGlows(true);
      setMarks([]);
      say("spark", true);
      kick = { x: 0.9, z: 0, until: now + 0.14 };
    };
    const grab = (e: React.PointerEvent) => {
      if (!spark || spark.mode === "caught" || spark.mode === "home") return;
      e.preventDefault();
      (e.target as Element).setPointerCapture?.(e.pointerId);
      Object.assign(spark, { mode: "finger", id: e.pointerId, at: now });
      touched = now;
    };
    const touch = (part: Part, side = 1) => {
      if (awake()) return;
      if (part !== "feet") setMarks([]);
      excited = Math.min(1, excited + 0.2);
      taps.push(now);
      while (taps.length && now - taps[0] > 2.6) taps.shift();
      const twice = taps.length > 1 && now - taps[taps.length - 2] < 0.36;
      if (taps.length >= 5 && state === "stand") {
        taps.length = 0;
        const { x, w, tall } = { ...aims(), tall: p.tall };
        const way = p.x > w - tall ? -1 : p.x < tall ? 1 : side > 0 ? -1 : 1;
        p.home = Math.max(tall * 0.5, Math.min(w - tall * 0.5, (p.home ?? x) + way * tall * 0.75));
        start("dodge", way);
        p.vy = -p.tall * 2.2;
        return say("dodge");
      }
      if (twice && (part === "head" || part === "belly")) return jump(), say("again");
      // The same place again and again is not the same thing again and again.
      row = row && row.part === part && now - row.at < 7 ? { part, times: row.times + 1, at: now } : { part, times: 0, at: now };
      const name = reactionTo(part, row.times);
      const words = ({ head: "hello", nose: "nose", cheek: "cheek", feather: "feather", tail: "tail", wing: "wing", belly: "belly", feet: "belly" } as const)[part];
      start(name, side);
      const silent = name === "huff" || (name === "sneeze" && part === "nose");
      if (part === "feather") kick = { x: side * 1.2, z: 0.5, until: now + 0.16 };
      if (part === "tail") pull = { x: -0.9, y: -0.6, until: now + 0.16 };
      const before = counts.current[words] ?? 0;
      if (!silent) say(words);
      // Without words there is a small sound.
      if (silent || !sayFor(words, before)) chirp(name === "huff" ? "huff" : part === "feather" || part === "tail" || part === "wing" ? "rustle" : part === "nose" ? "gasp" : row.times ? "curious" : "happy");
    };
    let kick: { x: number; z: number; until: number } | null = null;
    let pull: { x: number; y: number; until: number } | null = null;

    const spot = (e: { clientX: number; clientY: number }) => {
      const box = el.getBoundingClientRect();
      return { x: ((e.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((e.clientY - box.top) / box.height) * 2 };
    };
    const down = (e: React.PointerEvent) => {
      if (hold || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      const at = spot(e);
      const part = body.at(at.x, at.y);
      if (!part) return;
      main.current?.focus({ preventScroll: true });
      // The page behind must not take the finger over.
      (e.target as Element).setPointerCapture?.(e.pointerId);
      clearTimeout(soon.current);
      hold = { id: e.pointerId, part, x: e.clientX, y: e.clientY, at: now, dx: 0, dy: 0, moved: 0, path: 0, said: false, mode: "press", feet: { x: p.x, y: p.y }, heading: null, turned: 0 };
      mouse = { x: e.clientX, y: e.clientY, at: now };
      touched = now;
      if (part === "head" || part === "belly") impact = Math.min(impact, -0.08);
    };
    const move = (e: PointerEvent) => {
      if (spark?.mode === "finger" && e.pointerId === spark.id) (spark.x = e.clientX), (spark.y = e.clientY), (touched = now);
      if (e.pointerType === "mouse" || hold) mouse = { x: e.clientX, y: e.clientY, at: now };
      if (!hold || e.pointerId !== hold.id) return;
      const [dx, dy] = [e.clientX - hold.x, e.clientY - hold.y];
      const step = Math.hypot(dx - hold.dx, dy - hold.dy);
      // Carried in a circle: how far has the way turned in all?
      if (step > 3) {
        const heading = Math.atan2(dy - hold.dy, dx - hold.dx);
        if (hold.heading !== null) hold.turned += Math.atan2(Math.sin(heading - hold.heading), Math.cos(heading - hold.heading));
        hold.heading = heading;
      }
      hold.path += step;
      [hold.dx, hold.dy] = [dx, dy];
      hold.moved = Math.max(hold.moved, Math.hypot(dx, dy));
      touched = now;
      if (hold.mode === "press" && hold.moved > 8) {
        if (asleep) awake();
        hold.mode = hold.part === "feather" || hold.part === "tail" ? "pull" : ["head", "nose", "cheek"].includes(hold.part) ? "stroke" : "carry";
        if (hold.mode === "carry") lift();
      }
      if (hold.mode === "stroke" && hold.moved > p.tall * 0.42) (hold.mode = "carry"), lift();
      if (hold.mode === "stroke" && hold.path > p.tall * 0.25 && !hold.said) (hold.said = true), counts.current.stroke ? chirp("happy") : say("stroke");
      if (hold.mode === "pull" && hold.moved > p.tall * 0.16 && !hold.said) {
        hold.said = true;
        say(hold.part === "tail" ? "tail" : "feather");
        if (hold.part === "tail") start("turn");
      }
    };
    const lift = () => {
      state = "held";
      const h = hold!;
      pivot = { x: h.x, y: h.y, vx: 0, vy: 0 };
      grip = { x: (h.x - p.x) / p.tall, y: (p.y - h.y) / p.tall - MIDDLE };
      turned = { angle: 0, turn: 0 };
      h.said = false;
      act = leap = null;
      setMarks([]);
      say("lift");
    };
    const up_ = (e: PointerEvent) => {
      if (spark?.mode === "finger" && e.pointerId === spark.id) Object.assign(spark, { mode: "roams", at: now, cx: spark.x });
      if (!hold || e.pointerId !== hold.id) return;
      const was = hold;
      hold = null;
      touched = now;
      if (was.mode === "press" && now - was.at < 0.6 && e.type === "pointerup") return touch(was.part, was.x > p.x ? 1 : -1);
      if (was.mode === "stroke") return void start("nuzzle", was.dx < 0 ? -1 : 1);
      if (was.mode === "carry") {
        state = "fall";
        bounced = false;
        const { floor } = aims();
        fellFrom = (floor - p.y) / p.tall;
        // Part of the speed of the hand stays, never more than it can take.
        const most = p.tall * 5;
        (p.vx = Math.max(-most, Math.min(most, p.vx * 0.7))), (p.vy = Math.max(-most * 0.8, Math.min(most, p.vy * 0.7)));
        p.home = p.x;
        dizzy = Math.abs(was.turned) > Math.PI * 3.2;
      }
    };
    let dizzy = false;
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up_);
    addEventListener("pointercancel", up_);
    hands.current = { touch: (part, side) => ((touched = now), touch(part, side)), jump: () => ((touched = now), jump()), down, grab, act: (name) => ((touched = now), asleep ? awake() : state === "stand" && start(name)), sleep: () => ((touched = now - NAP - 1), (tired = 0)), wake: () => void (asleep ? awake() : start("wake")), spark: () => ((touched = now), release()) };

    const place = (tall: number, h: number, floor: number) => {
      const { near } = live.current;
      const side = tall * ROOM;
      const css = Math.round(side);
      if (Math.abs(css - sizeNow) > (css === Math.round(aims().tall * ROOM) ? 0 : 40)) {
        sizeNow = css;
        body.size(Math.max(css, 160), Math.min(devicePixelRatio || 1, 2));
      }
      const [x, y] = [p.x - side / 2, p.y - 0.4136 * tall - side / 2];
      el.style.width = el.style.height = `${side}px`;
      el.style.transform = `translate3d(${x}px,${y}px,0)`;
      if (zone.current) (zone.current.style.width = zone.current.style.height = `${side}px`), (zone.current.style.transform = `translate3d(${x}px,${y}px,0)`);
      if (main.current) main.current.style.transform = `translate3d(${p.x - tall * 0.36}px,${p.y - tall * 0.98}px,0)`, (main.current.style.width = `${tall * 0.72}px`), (main.current.style.height = `${tall}px`);
      if (ground.current) (ground.current.style.top = `${floor - 26}px`);
      // The ground and the size of Phi now, so that every line stays in the scale of the picture.
      lines.current?.style.setProperty("--floor", `${floor}px`);
      lines.current?.style.setProperty("--tall", `${p.tall}px`);
      if (spark && ember.current) ember.current.style.transform = `translate3d(${spark.x}px,${spark.y}px,0)`;
      const high = Math.max(0, floor - p.y) / tall;
      if (shade.current) {
        // Small and soft when it is high, wide and sharp when it stands.
        shade.current.style.transform = `translate3d(${p.x - tall * 0.36}px,${floor - tall * 0.055}px,0) scale(${Math.max(0.3, 1 - high * 0.3)})`;
        shade.current.style.width = `${tall * 0.72}px`;
        shade.current.style.height = `${tall * 0.11}px`;
        shade.current.style.opacity = String(Math.max(0.12, 0.85 * Math.exp(-high * 1.1)));
        shade.current.style.filter = high > 0.03 ? `blur(${Math.min(14, 1 + high * 9)}px)` : "";
      }
      if (cloud.current) {
        const wide = document.documentElement.clientWidth;
        const [bw, bh] = [cloud.current.offsetWidth, cloud.current.offsetHeight];
        const toRight = p.x < wide * 0.42;
        const bx = wide < 640 ? p.x - bw / 2 : toRight ? p.x + tall * 0.4 : p.x - tall * 0.4 - bw;
        const by = wide < 640 ? p.y - tall * 1.06 - bh : p.y - tall * 0.82 - bh / 2;
        cloud.current.style.transform = `translate3d(${Math.max(10, Math.min(wide - bw - 10, bx))}px,${Math.max(near && live.current.far && wide < 640 ? 66 : 8, Math.min(h - bh - 8, by))}px,0)`;
      }
    };

    /** With reduced motion a small Phi that has nothing to do is a still picture: it is drawn again only when one of these changes. */
    let rested = 0, rest = 0;
    const scene = () => {
      const { near, planet, left } = live.current;
      return [near, planet, left, state, act?.name, hold?.id, spark?.mode, Boolean(speech()), ...Object.values(aims())].join();
    };
    const sleep = (was: string) => {
      rest = window.setTimeout(() => (still() && scene() === was ? sleep(was) : ((rested = 0), (frame = requestAnimationFrame(tick)))), 100);
    };
    const tick = (stamp: number) => {
      const { near, planet } = live.current;
      if (still() && !near && !hold && !act && !spark && state === "stand" && !speech()) {
        // Nothing glides now, so a few pictures are enough: the head follows the eyes, and the feathers follow the head.
        if (++rested > 6) return sleep(scene());
      } else rested = 0;
      frame = requestAnimationFrame(tick);
      const busy = near || hold || state !== "stand" || act || Math.abs(p.tall - aims().tall) > 1;
      // The small one is drawn less often, and a sleeping one less again.
      if (!busy && !rested && stamp - drawn < (asleep ? 90 : 38)) return;
      const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
      last = drawn = stamp;
      now += dt;
      const calmly = still();
      const { tall, x, floor: goal, w, h } = aims();
      // The ground glides to its new height, and takes Phi along.
      if (!base) base = goal;
      const lift = near && !calmly ? (goal - base) * (1 - Math.exp(-dt * 9)) : goal - base;
      base += lift;
      if (p.tall) p.y += lift;
      const floor = base;
      if (!p.tall) Object.assign(p, { tall, x, y: floor });
      const g = (PLANETS[planet].g * p.tall) / TALL;

      // ---- Where it is ----
      const [wasX, wasY] = [p.x, p.y];
      p.tall = calmly ? tall : p.tall + (tall - p.tall) * (1 - Math.exp(-dt * 9));
      if (state === "held" && hold) {
        // It hangs from the point where it is held. The finger moves the point; weight and wings do the rest.
        const at = { x: hold.x + hold.dx, y: hold.y + hold.dy };
        const ease = calmly ? 1 : 1 - Math.exp(-dt * 26);
        const nx = pivot.x + (at.x - pivot.x) * ease, ny = pivot.y + (at.y - pivot.y) * ease;
        const [vx, vy] = [(nx - pivot.x) / Math.max(dt, 0.001) / p.tall, (pivot.y - ny) / Math.max(dt, 0.001) / p.tall];
        const most = (x: number) => Math.max(-55, Math.min(55, x));
        const push = { x: most((vx - pivot.vx) / Math.max(dt, 0.001)), y: most((vy - pivot.vy) / Math.max(dt, 0.001)) };
        pivot = { x: nx, y: ny, vx, vy };
        // Held at a foot it would hang upside down, so the finger slides up to the chest.
        grip.y += (Math.max(0.16, grip.y) - grip.y) * (1 - Math.exp(-dt * 7));
        turned = calmly ? { angle: 0, turn: 0 } : swing(turned.angle, turned.turn, grip, push, PLANETS[planet].g, dt);
        const [c, s] = [Math.cos(turned.angle), Math.sin(turned.angle)];
        p.x = nx - (grip.x * c - grip.y * s) * p.tall;
        p.y = ny + (grip.x * s + grip.y * c) * p.tall + MIDDLE * p.tall;
        // It never leaves the picture and never goes through the ground.
        const back = { x: Math.max(p.tall * 0.3, Math.min(w - p.tall * 0.3, p.x)), y: Math.max(p.tall * 0.85, Math.min(floor, p.y)) };
        (p.x = back.x), (p.y = back.y);
        if (dt) (p.vx = p.vx * 0.75 + ((p.x - wasX) / dt) * 0.25), (p.vy = p.vy * 0.75 + ((p.y - wasY) / dt) * 0.25);
        if (floor - p.y > p.tall * 0.9 && !hold.said) (hold.said = true), say("high");
      } else if (state === "fall") {
        // Let go: it falls as everything falls on this planet, measured in its own height of 30 cm.
        if (calmly) p.y = floor;
        p.y += p.vy * dt + (g * dt * dt) / 2;
        p.vy += g * dt;
        p.x += p.vx * dt;
        if (p.x < p.tall * 0.4 || p.x > w - p.tall * 0.4) (p.x = Math.max(p.tall * 0.4, Math.min(w - p.tall * 0.4, p.x))), (p.vx *= -0.4);
        // In the air it turns itself upright.
        turned.turn += (-turned.angle * 60 - turned.turn * 9) * dt;
        turned.angle += turned.turn * dt;
        if (p.y >= floor) {
          const hard = p.vy / p.tall;
          p.y = floor;
          impact = -Math.min(0.26, 0.04 + hard * 0.05);
          if (hard > 1.8 && !bounced && !calmly) (bounced = true), (p.vy *= -0.3), (p.vx *= 0.4);
          else {
            state = "stand";
            p.vx = p.vy = 0;
            p.home = p.x;
            turned = { angle: 0, turn: 0 };
            const gently = fellFrom < 0.22;
            start(dizzy ? "shake" : gently ? "soft" : "land");
            chirp("land");
            say(dizzy ? "spin" : gently ? "soft" : "land");
            dizzy = false;
          }
        }
      } else if (state === "jump" && leap) {
        // First the camera, then the legs.
        if (!leap.from && (Math.abs(p.tall - tall) > 4 || Math.abs(p.x - x) > 3)) leap.crouch = now;
        if (!leap.from) (p.x += (x - p.x) * (1 - Math.exp(-dt * 9))), (p.y = floor);
        const t = now - leap.crouch;
        if (t > 0.72) {
          leap.from ||= now;
          const flight = jumpOn(leap.planet);
          const s = now - leap.from;
          if (!s && near && leap.planet !== "earth") say("up", true), voice.now().made?.[SAYS.up[0].en] || chirp("whee");
          if (near && leap.words !== null && !leap.said && s > leap.words) (leap.said = true), say("moon", true);
          p.y = floor - (flight.at(Math.min(s, flight.time)) / TALL) * p.tall;
          p.vy = (p.y - wasY) / Math.max(dt, 0.001);
          if (s >= flight.time) {
            state = "stand";
            p.y = floor;
            p.vy = 0;
            impact = -0.2;
            landed(leap.planet);
            feel(leap.planet === "earth" ? "proud" : leap.planet === "moon" ? "confused" : "excited", 2.2);
            leap = null;
            // One small bounce, with a seventh of the speed, under the same gravity.
            state = "hop";
            p.vx = 0;
            p.vy = -((PUSH / 7) * p.tall) / TALL;
          }
        }
      } else if (state === "hop") {
        // A hop and a leap are throws: the ground lets go, and gravity brings it back.
        p.y += p.vy * dt + (g * dt * dt) / 2;
        p.vy += g * dt;
        p.x = Math.max(p.tall * 0.45, Math.min(w - p.tall * 0.45, p.x + p.vx * dt));
        if (p.y >= floor && p.vy > 0) {
          impact = -Math.min(0.2, 0.05 + (p.vy / p.tall) * 0.014);
          p.y = floor;
          p.vx = p.vy = 0;
          p.home = p.x;
          state = "stand";
        }
      } else {
        p.x = calmly ? x : p.x + (x - p.x) * (1 - Math.exp(-dt * 9));
        if (p.vy || p.y < floor - 1) {
          p.vy += p.tall * 9 * dt;
          p.y = Math.min(floor, p.y + p.vy * dt);
          if (p.y >= floor) (p.vy = 0), (impact = -0.12);
        } else p.y = calmly ? floor : p.y + (floor - p.y) * (1 - Math.exp(-dt * 7));
      }

      // ---- The spark, and the chase ----
      if (spark) {
        touched = now;
        const s = now - spark.at;
        const mouth = { x: p.x, y: p.y - p.tall * 0.5 };
        const slide = (tx: number, ty: number, speed: number) => ((spark!.x += (tx - spark!.x) * (1 - Math.exp(-dt * speed))), (spark!.y += (ty - spark!.y) * (1 - Math.exp(-dt * speed))));
        if (spark.mode === "leaves" || spark.mode === "roams") {
          spark.cx ||= Math.max(p.tall * 1.2, Math.min(w - p.tall * 1.2, p.x));
          const { x: rx, y: ry } = roam(now - spark.from);
          const wide = Math.min(w * 0.4, p.tall * 1.35);
          const cx = Math.max(wide + 20, Math.min(w - wide - 20, spark.cx));
          // After two misses the spark lets itself be caught, at any screen size.
          if (state === "hop" && next.leap && next.works && spark.tries > 1) slide(mouth.x, mouth.y, 9);
          else slide(cx + rx * wide, floor - p.tall * (1.18 + 0.3 * ry), spark.mode === "leaves" && s < 1 ? 1.6 : 5);
          if (spark.mode === "leaves" && s > 1.5) spark.mode = "roams";
        } else if (spark.mode === "caught") {
          slide(mouth.x, mouth.y, 26);
          if (s > 1.1) (spark.mode = "home"), (spark.at = now);
        } else if (spark.mode === "home") {
          const tip = body.place(0, 1.6, 0, "QuillCrest");
          const box = el.getBoundingClientRect();
          slide(box.left + tip.x * box.width, box.top + tip.y * box.height, 7);
          if (s > 0.7) {
            spark = null;
            setGlows(false);
            setOffers(TWO);
          }
        }
        if (spark && (spark.mode === "roams" || spark.mode === "finger")) {
          const dx = spark.x - p.x;
          const above = floor - spark.y;
          if (state === "hop" && next.leap && Math.hypot(spark.x - mouth.x, spark.y - mouth.y) < p.tall * 0.3) {
            if (next.works) {
              Object.assign(spark, { mode: "caught", at: now });
              say("caught", true);
              next.leap = 0;
              start("cheer");
            } else if (spark.mode === "roams") spark.cx = p.x + (p.x > w / 2 ? -1 : 1) * p.tall * 1.3;
          }
          if (state === "stand" && next.leap) {
            // It came down with an empty beak.
            next = { ...next, leap: 0, crouch: false, at: now + 1.5 };
            spark.tries++;
            start("miss");
            say("missed", true);
          } else if (state === "stand" && !act && now > next.at) {
            if (next.crouch) {
              const high = Math.max(p.tall * 0.12, Math.min(p.tall * 1.5, above - p.tall * 0.5));
              const { up, time } = leapTo(high, g);
              state = "hop";
              p.vy = -up;
              p.vx = Math.max(-p.tall * 2.5, Math.min(p.tall * 2.5, dx / time));
              next = { ...next, leap: high, crouch: false, works: catches(spark.tries, Math.random()) };
            } else if (Math.abs(dx) < p.tall * 0.55 && above < p.tall * 2) (next.crouch = true), (next.at = now + 0.24);
            else {
              const { up, time } = leapTo(p.tall * 0.16, g);
              state = "hop";
              p.vy = -up;
              p.vx = Math.sign(dx) * Math.min(Math.abs(dx), p.tall * 0.42) / (2 * time);
              next.at = now + 2 * time + 0.13;
            }
          }
        }
      }

      // ---- What it does ----
      const wish = calm();
      const speed = { x: (p.x - wasX) / Math.max(dt, 0.001) / p.tall, y: (wasY - p.y) / Math.max(dt, 0.001) / p.tall };
      if (!calmly && state !== "stand") wish.speed = { x: Math.max(-2.5, Math.min(2.5, speed.x)), y: Math.max(-2.5, Math.min(2.5, speed.y)) };
      else if (!calmly) wish.speed.x = Math.max(-1.2, Math.min(1.2, speed.x));
      excited = Math.max(0, excited - dt * 0.03);
      const idle = now - touched;
      const head = { x: p.x, y: p.y - p.tall * 0.62 };
      const reach = near ? 900 : 380;
      const seen = mouse && now - mouse.at < 5 && Math.hypot(mouse.x - head.x, mouse.y - head.y) < reach;
      if (spark && spark.mode !== "caught") (look = { x: Math.max(-1, Math.min(1, (spark.x - head.x) / (p.tall * 0.8))), y: Math.max(-1, Math.min(1, (head.y - spark.y) / (p.tall * 0.7))) }), (glance = now + 2);
      else if (seen) (look = { x: Math.max(-1, Math.min(1, (mouse!.x - head.x) / (p.tall * 0.9))), y: Math.max(-1, Math.min(1, (head.y - mouse!.y) / (p.tall * 0.9))) }), (glance = now + 3);
      else if (now > glance && !calmly) {
        // Nobody is near: a look around, and then back to the person in front of the screen.
        look = Math.abs(look.x) > 0.1 ? { x: 0, y: 0 } : { x: (Math.random() - 0.5) * 1.4, y: (Math.random() - 0.3) * 0.7 };
        glance = now + 1.6 + Math.random() * 4;
      }
      // While the visitor writes to it, it looks down at the words.
      wish.look = near && live.current.talks && !hold ? { x: 0, y: -0.7 } : { ...look };
      if (!calmly && now > blink) {
        // Now and then two blinks together, never at a fixed time.
        if (now > blink + 0.13) blink = now + (Math.random() < 0.18 ? 0.12 : 1.4 + Math.random() * 4.6);
        else wish.blink = 1;
      }
      let emotion: Emotion = now < mood.until ? mood.emotion : excited > 0.75 ? "playful" : (seen || spark) && near ? "curious" : "neutral";
      if (state === "stand" && !act && !hold && !calmly) {
        // By itself, at its own times and in no fixed order.
        if (idle < 5) alone = Math.max(alone, now + 3 + Math.random() * 4);
        else if (now > alone && !asleep && !tired && !leap && !spark && !speech()) {
          const list = near ? ALONE.big : ALONE.small;
          let pick = Math.floor(Math.random() * list.length);
          if (list[pick] === lately) pick = (pick + 1) % list.length;
          lately = list[pick];
          start(lately, Math.random() < 0.5 ? -1 : 1);
          if (near) lately === "count" || lately === "look" ? chirp("hum") : lately === "inspect" ? chirp("rustle") : lately === "peek" && chirp("curious");
          alone = now + (near ? 6 : 13) + Math.random() * (near ? 6 : 14);
        }
        if (!asleep && idle > NAP && !tired) (tired = now), start("yawn"), near && (voice.now().on ? chirp("yawn") : null, say("doze", true));
        if (tired && idle < NAP) tired = 0;
        if (tired && now - tired > 2.4) (asleep = true), (tired = 0);
      }
      if (!calmly && state === "stand" && !asleep) {
        // Its weight goes from one foot to the other, the eyes are never quite still, and the feather catches a little air.
        wish.roll += 0.022 * Math.sin(now * 0.61) + 0.014 * Math.sin(now * 0.23 + 1);
        wish.head.roll += 0.03 * Math.sin(now * 0.37 + 2);
        wish.look.x += 0.05 * Math.sign(Math.sin(now * 1.9) + Math.sin(now * 0.83));
        if (now > twitch && !act) (kick = { x: (Math.random() - 0.5) * 0.9, z: Math.random() * 0.3, until: now + 0.12 }), (twitch = now + 5 + Math.random() * 9);
      }
      if (asleep) (emotion = "asleep"), (wish.look = { x: 0, y: -0.4 });
      if (act) {
        const { time, at } = ACTS[act.name];
        const k = (now - act.from) / time;
        if (k >= 1) act = null;
        else {
          const m = at(k, act.side);
          emotion = m.emotion ?? emotion;
          squash = m.squash ?? 1;
          Object.assign(wish, { yaw: m.yaw ?? 0, roll: m.roll ?? 0, pitch: m.pitch ?? 0, flap: m.flap ?? 0, wing: wish.wing + (m.wing ?? 0), arm: m.arm ?? 0, cross: m.cross ?? 0, beak: m.beak ?? 0, crest: m.crest ?? null, blink: Math.max(wish.blink, m.blink ?? 0) });
          wish.head = { nod: m.nod ?? 0, roll: m.tilt ?? 0, yaw: m.turn ?? 0 };
          if (m.look) wish.look = m.look;
        }
      } else squash = 1;
      if (hold) {
        const [dx, dy] = [hold.dx / p.tall, hold.dy / p.tall];
        if (hold.mode === "stroke") {
          emotion = "happy";
          wish.blink = 1;
          wish.head.roll = Math.max(-0.3, Math.min(0.3, -dx * 1.4));
          wish.head.nod = 0.08;
          // It leans into the hand.
          wish.roll = Math.max(-0.14, Math.min(0.14, -dx * 0.7));
          squash = 0.95 + 0.015 * Math.sin(now * 9);
        } else if (hold.mode === "pull" && hold.part === "feather") (wish.crest = { x: dx * 3.2, z: dy * 2 }), (emotion = "surprised"), (wish.head.roll -= dx * 0.5), (wish.look = { x: dx, y: 1 });
        else if (hold.mode === "pull") (wish.tail = { x: dx * 3, y: -dy * 3 }), (wish.roll = -dx * 0.25), act || (emotion = "surprised");
        else if (hold.mode === "press" && now - hold.at > 0.6) {
          emotion = "curious";
          if (!hold.said) (hold.said = true), say("hold");
        }
      }
      if (kick) now < kick.until ? (wish.crest = kick) : (kick = null);
      if (pull) now < pull.until ? (wish.tail = pull) : (pull = null);
      if (state === "held") {
        emotion = Math.hypot(p.vx, p.vy) > p.tall * 2.4 ? "excited" : "surprised";
        wish.hang = 1;
        const tips = Math.min(1, Math.abs(turned.angle) * 0.7 + Math.abs(turned.turn) * 0.16);
        wish.hangs = turned.angle;
        // The wings open to balance, more the further it swings, and it looks where it is going.
        wish.wing = -0.25 - tips * 0.7;
        wish.flap = tips > 0.28 ? tips * 0.7 : 0;
        if (tips > 0.5) emotion = "startled";
        if (Math.hypot(p.vx, p.vy) > p.tall * 0.6) wish.look = { x: Math.max(-1, Math.min(1, p.vx / p.tall / 1.6)), y: Math.max(-1, Math.min(1, -p.vy / p.tall / 1.6)) };
        wish.head.roll = -turned.angle * 0.45;
        squash = 1.05;
      } else if (state === "fall") (wish.hangs = turned.angle), (emotion = fellFrom > 0.6 ? "startled" : "surprised"), (wish.hang = 1), (wish.flap = 1), (squash = 1.07);
      else if (state === "hop") {
        if (next.leap) (wish.flap = 0.6), (wish.wing = -0.6), (wish.hang = 0.7), (squash = p.vy < 0 ? 1.12 : 1), act || (emotion = "excited"), (wish.pitch = p.vy < 0 ? -0.16 : 0.08);
        else (squash = 1.03), (wish.roll = (p.vx / p.tall) * -0.05), (wish.wing = -0.2);
      } else if (state === "stand" && next.crouch) (squash = 0.8), (wish.wing = 0.4), (emotion = "focused");
      else if (state === "jump" && leap) {
        // Down, a breath, a look to the sky, and off. Up with wide wings and joy, near the top a look down, and then ready for the ground.
        const wait = now - leap.crouch, flight = jumpOn(leap.planet).time, k = leap.from ? (now - leap.from) / flight : 0;
        const long = flight > 1;
        if (!leap.from) (squash = wait < 0.12 ? 0.94 : wait < 0.56 ? 0.8 : 0.72), (emotion = "focused"), (wish.wing = wait < 0.4 ? 0.3 : 0.65), (wish.look = { x: 0, y: wait < 0.3 ? -0.6 : 1 }), (wish.pitch = 0.08);
        else if (k < (long ? 0.36 : 0.45)) (squash = 1.12), (emotion = "excited"), (wish.wing = -0.75), (wish.hang = 0.7), (wish.look = { x: 0, y: 0.9 }), (wish.pitch = -0.08);
        else if (long && k < 0.8) (squash = 1.02), (emotion = k < 0.52 ? "startled" : "confused"), (wish.wing = -0.45), (wish.flap = k > 0.44 && k < 0.6 ? 0.5 : 0), (wish.hang = 1), (wish.look = { x: k > 0.62 ? 0.5 : -0.2, y: -1 }), (wish.head.nod = 0.16);
        else (squash = 1.05), (emotion = "focused"), (wish.wing = -0.9), (wish.hang = 0.3), (wish.look = { x: 0, y: -0.9 }), (wish.head.nod = 0.1), (wish.pitch = 0.05);
      }
      impact *= Math.exp(-dt * 9);
      if (mouse && hold) mouse.at = now;
      wish.squash = squash + impact;
      wish.emotion = emotion;
      // ---- Speaking ----
      const says = calmly ? null : speech();
      if (says) {
        talked = now;
        if (says.about) {
          // A breath before the first word, and the eyes go to the person.
          wish.head.nod -= 0.07;
          wish.squash += 0.025;
          if (!act && !hold && state === "stand") wish.look = { x: 0, y: 0.1 };
        } else {
          wish.talks = true;
          wish.beak = says.open * 0.2;
          // An important word gets a nod and the brows. Between two sentences it blinks once.
          wish.head.nod += says.open * 0.03 + says.stress * 0.13;
          wish.head.roll += 0.05 * Math.sin(now * 1.7);
          wish.brow = says.stress * 0.035;
          if (says.pause && !paused && blink > now + 0.4) blink = now;
          paused = says.pause;
        }
      } else if (now - talked < 0.5 && !act && state === "stand") wish.head.nod += 0.05;
      el.dataset.beak = says && !says.about ? says.open.toFixed(2) : "";
      body.move(wish, dt, calmly);
      place(p.tall, h, floor);
      body.draw();
      el.dataset.state = asleep ? "asleep" : state;
      el.dataset.act = act?.name ?? hold?.mode ?? "";
      el.dataset.emotion = emotion;
    };
    void body.load().then(
      () => {
        if (dead) return;
        setReady(true);
        calling.come = forwards.current;
        if (calling.wanted) (calling.wanted = false), forwards.current();
        frame = requestAnimationFrame(tick);
      },
      (error) => (console.warn("The living Phi could not be loaded.", error), dead || failed())
    );
    const lost = () => failed();
    el.addEventListener("webglcontextlost", lost);
    return () => {
      dead = true;
      calling.come = null;
      cancelAnimationFrame(frame);
      clearTimeout(rest);
      el.removeEventListener("webglcontextlost", lost);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up_);
      removeEventListener("pointercancel", up_);
      clearTimeout(gone.current);
      clearTimeout(soon.current);
      stop();
      body.dispose();
      el.remove();
    };
  }, [dock, failed, say]);

  const forward = () => {
    if (live.current.near) return;
    setNear(true);
    say("hello", true);
    // The words for the first touches are fetched now, one after the other, so that a sound comes with its movement and not after it.
    void (async () => {
      for (const key of ["feather", "tail", "stroke", "nose", "cheek", "wing", "belly", "lift", "land", "earth", "invite", "up", "moon", "why"] as Say[]) await prime(SAYS[key][0].en);
    })();
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  };
  forwards.current = forward;
  const away = useCallback(() => {
    setNear(false);
    setLine(null);
    setMarks([]);
    setOffers([]);
    setTalks(false);
    setExplains(false);
    jumps.current = 0;
    clearTimeout(soon.current);
    setPlanet("earth");
    stop();
    requestAnimationFrame(() => dock.current?.focus({ preventScroll: true }));
  }, [dock]);
  useEffect(() => {
    if (!near) return;
    const press = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && away();
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [near, away]);

  // It takes the place of the flat button, and the focus with it.
  useEffect(() => {
    if (calling.focus && document.activeElement === document.body) dock.current?.focus({ preventScroll: true });
  }, [dock]);
  useEffect(() => void (talks && field.current?.focus({ preventScroll: true })), [talks]);

  /** Phi points at the experiment and says one sentence, and then the page opens. */
  const throwIt = () => {
    hands.current?.act("point");
    say("angle", true);
    setTimeout(() => go(LAB), quiet ? 0 : 1700);
  };
  /** An ordinary sentence. What is a question goes to the conversation, where the answers are checked. */
  const hear = (text: string) => {
    const said = text.trim();
    if (!said) return;
    setWords("");
    if (marks.length && wantsCode(said)) return say("python", true);
    const answer = casual(said, turns.current++);
    if (!answer) return question({ text: said }, said);
    // Talking is done close by.
    setMarks([]);
    setExplains(false);
    tell(answer.say);
    setOffers(answer.offers);
    const h = hands.current;
    if (!h || !answer.act) return;
    if (answer.act === "jump") setTimeout(h.jump, 500);
    else if (answer.act === "moon" || answer.act === "mars" || answer.act === "earth") answer.id === "surprise" ? h.act("look") : jumpOnto(answer.act);
    else if (answer.act === "sleep") h.sleep();
    else if (answer.act === "wake") h.wake();
    else h.act(({ dance: "dance", spark: "cheer", "look-up": "look", laugh: "tickle", balance: "balance" } as const)[answer.act]);
  };
  const en = language === "en";
  const jumpOnto = (to: Planet) => {
    setPlanet(to);
    clearTimeout(soon.current);
    setExplains(false);
    setLine(null);
    setTimeout(() => hands.current?.jump(), to === planet ? 0 : 420);
  };
  // The page behind stands still while Phi plays in front of it, and the Tab key stays with Phi.
  useEffect(() => {
    const el = root.current;
    if (!near || !el) return;
    const hold = (e: Event) => e.cancelable && e.preventDefault();
    const tab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const all = Array.from(el.querySelectorAll<HTMLElement>("button:not(:disabled), input")).filter((x) => x.getClientRects().length);
      const at = all.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus();
    };
    el.addEventListener("wheel", hold, { passive: false });
    el.addEventListener("touchmove", hold, { passive: false });
    addEventListener("keydown", tab);
    return () => {
      el.removeEventListener("wheel", hold);
      el.removeEventListener("touchmove", hold);
      removeEventListener("keydown", tab);
    };
  }, [near]);
  const done = [...marks].sort((a, b) => a.up - b.up);

  return (
    <div ref={root} {...(near ? { role: "dialog", "aria-modal": true, "aria-label": en ? "Play with Phi" : "ফাই এর সাথে খেলা" } : {})} data-testid="phi-stage-live" data-planet={planet} className={`relative ${near ? "z-[80]" : "z-40"}`}>
      {/* The page stays where it was, only darker. */}
      {PLACES.map((x) => (
        <div key={x} aria-hidden="true" data-testid={x === planet ? "phi-sky" : undefined} className={`fixed inset-0 z-40 touch-none transition-opacity duration-[400ms] ${near && x === planet ? "" : "pointer-events-none opacity-0"}`} style={{ background: SKY[x] }} />
      ))}
      <div ref={ground} aria-hidden="true" className={`pointer-events-none fixed inset-x-[-25vw] bottom-0 z-40 transition-opacity duration-[400ms] ${near ? "" : "opacity-0"}`}>
        {PLACES.map((x) => <div key={x} className={`absolute inset-0 rounded-[50%_50%_0_0/3.2rem_3.2rem_0_0] shadow-[inset_0_2px_0_rgb(255_226_150/0.35)] transition-opacity duration-[400ms] ${x === planet ? "" : "opacity-0"}`} style={{ background: GROUND[x] }} />)}
      </div>
      <div ref={lines}>
        {/* Phi as it was at the top of each jump, in the same scale. */}
        {done.map((m) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={m.planet} src={quillSrc("surprised")} alt="" className={`pointer-events-none fixed left-1/2 top-0 z-40 opacity-30 [--side:-1] sm:[--side:1] ${explains ? "max-sm:hidden" : ""}`} style={{ height: "var(--tall)", transform: `translate(calc(-50% + var(--side) * ${SIDE[m.planet]} * var(--tall)), calc(var(--floor) - ${m.up + 0.98} * var(--tall)))` }} />
        ))}
        {done.map((m) => {
          const { height, time } = jumpOn(m.planet);
          return (
            <p key={m.planet} data-testid={`phi-mark-${m.planet}`} className={`pointer-events-none fixed left-1/2 top-0 z-40 w-[min(34rem,94vw)] border-t-2 border-dashed border-action text-right font-mono text-lg leading-tight ${explains ? "max-sm:hidden" : ""}`} style={{ transform: `translate(-50%, calc(var(--floor) - ${m.up} * var(--tall)))` }}>
              <span className="mt-1 inline-block bg-surface/90 px-2 py-0.5 text-left"><b className="font-heading text-xl font-normal text-link">{word(PLANETS[m.planet].name, language)}</b><br />{height.toFixed(2)} m<span className="sm:hidden"> </span><br className="max-sm:hidden" />{time.toFixed(2)} s</span>
            </p>
          );
        })}
      </div>
      {far && (
        <p role="status" className="fixed left-3 right-16 top-3 z-40 text-base leading-snug text-muted sm:inset-x-24 sm:text-center" data-testid="phi-scale">
          {en ? <>Same push everywhere: {PUSH} m/s.<br className="sm:hidden" /> One scale, real time.<span className="max-sm:hidden"> Phi is {TALL} m tall, seen from further back.</span></> : `সবখানে একই লাফ: ওপরের দিকে ${PUSH} m/s। মাপ একটাই, সময় আসল। ফাই ${TALL} m লম্বা, ক্যামেরা একটু পেছনে।`}
        </p>
      )}
      <div ref={shade} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-40 rounded-[50%] bg-[radial-gradient(closest-side,rgb(10_6_0/0.95),rgb(10_6_0/0.6)_45%,transparent)]" style={{ width: 0 }} />
      <div ref={world} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-40 ${ready ? "" : "opacity-0"}`} />
      {!near && (
        // As large as the bird, so that it can keep off the page, and it takes a press only where the bird is.
        <button ref={dock} type="button" data-phi="dock" onClick={forward} onFocus={() => void (calling.focus = true)} onBlur={() => void (calling.focus = false)} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" title="Phi" style={{ clipPath: tucked ? `circle(24px at ${left ? 72 : 28}% 76%)` : "ellipse(38% 46% at 50% 54%)", transform: up || tucked ? `translate(${tucked ? (left ? "-55%" : "55%") : "0"}, ${-up}px)` : undefined }} className={`fixed bottom-3 z-40 h-[78px] w-[70px] sm:h-[108px] sm:w-[96px] ${left ? "left-[14px] sm:left-[16px]" : "right-[14px] sm:right-[16px]"}`} />
      )}
      {near && (
        <>
          <button ref={main} type="button" data-testid="phi-body" className="pointer-events-none fixed left-0 top-0 z-40 rounded-[50%]"
            aria-label={en ? "Phi. Press Enter to pat its head, or an arrow key to touch its feather, tail, wing or belly." : "ফাই। মাথায় হাত দিতে Enter চাপো, আর ঝুঁটি, লেজ, ডানা বা পেট ছুঁতে তীর চাপো।"}
            onKeyDown={(e) => KEYS[e.key] && (e.preventDefault(), hands.current?.touch(KEYS[e.key]))} onClick={(e) => e.detail === 0 && hands.current?.touch("head")} />
          <svg ref={zone} viewBox="0 0 100 100" aria-hidden="true" data-testid="phi-touch" className="pointer-events-none fixed left-0 top-0 z-40 select-none" onPointerDown={(e) => hands.current?.down(e)}>
            <g fill="transparent" style={{ pointerEvents: "all", touchAction: "none", cursor: "grab" }}>
              <ellipse cx="50" cy="55.5" rx="17" ry="21" />
              <ellipse cx="44" cy="27" rx="9" ry="15" transform="rotate(-24 44 27)" />
              <ellipse cx="32" cy="74" rx="10" ry="8" transform="rotate(-38 32 74)" />
            </g>
          </svg>
          {glows && (
            <div ref={ember} aria-hidden="true" data-testid="phi-ember" onPointerDown={(e) => hands.current?.grab(e)} className="fixed left-0 top-0 z-50 -ml-6 -mt-6 h-12 w-12 cursor-grab touch-none rounded-full bg-[radial-gradient(circle,#fff_0_9%,#ffe08a_16%,rgb(255_190_60/0.55)_30%,transparent_68%)]" />
          )}
          {explains && done.length > 0 && (
            <div className="fixed left-3 top-20 z-50 max-w-[min(21rem,calc(100vw-1.5rem))] border-l-2 border-action bg-surface/95 px-4 py-3 text-lg leading-snug sm:left-8 sm:top-24" data-testid="phi-physics">
              <p>{en ? `Phi leaves the ground with ${PUSH} m/s each time. Weaker gravity takes that speed away more slowly.` : `প্রতিবার ফাই ${PUSH} m/s বেগে মাটি ছাড়ে। মহাকর্ষ দুর্বল হলে সেই বেগ কমতে বেশি সময় লাগে।`}</p>
              <p className="mt-2 font-mono text-base">h = v² ÷ (2g)<br />t = 2v ÷ g</p>
              <ul className="mt-2 font-mono text-base">
                {done.map((m) => <li key={m.planet}>{word(PLANETS[m.planet].name, language)}: {PUSH}² ÷ (2 × {PLANETS[m.planet].g}) = {jumpOn(m.planet).height.toFixed(2)} m</li>)}
              </ul>
            </div>
          )}
          <button type="button" className={`${BUTTON} fixed right-3 top-3 z-50 w-11 !px-0 sm:right-5 sm:top-5`} data-testid="phi-away" onClick={away} aria-label={en ? "Back to the page" : "পাতায় ফিরে যাও"}>✕</button>
          <div ref={bar} className="fixed inset-x-0 bottom-3 z-50 mx-auto flex w-fit max-w-[calc(100vw-1rem)] flex-col items-center gap-2.5" data-testid="phi-bar">
            {done.length > 0 ? (
              // All of it at once: a bar that grows later would lift the ground under Phi.
              <>
                <div className="flex justify-center gap-2.5" data-testid="phi-places">
                  {PLACES.map((x) => (
                    <button key={x} type="button" data-testid={`phi-jump-${x}`} aria-pressed={x === planet} className={`${BUTTON} ${x === planet ? "!border-link text-link" : ""}`} onClick={() => jumpOnto(x)}>{word(PLANETS[x].name, language)}</button>
                  ))}
                </div>
                <div className="flex justify-center gap-2.5">
                  <button type="button" data-testid="phi-why" aria-expanded={explains} className={`${BUTTON} !border-action`} onClick={() => (setLine(null), setExplains(!explains))}>{en ? "Show the physics" : "পদার্থবিদ্যাটা দেখাও"}</button>
                  <button type="button" data-testid="phi-python" className={`${BUTTON} !border-action`} onClick={() => go(PYTHON[0].href!)}>{en ? "In Python" : "পাইথনে"} →</button>
                </div>
              </>
            ) : offers.length > 0 && (
              <div className="flex flex-wrap justify-center gap-2.5">
                {offers.map((o) => (
                  <button key={o.label.en} type="button" data-testid="phi-offer" className={`${BUTTON} !border-action`} onClick={() => (o.href === LAB ? throwIt() : o.href ? go(o.href) : o.text && hear(word(o.text, language)))}>{word(o.label, language)}{o.href ? " →" : ""}</button>
                ))}
              </div>
            )}
            {talks && (
              <form className="flex w-[min(30rem,calc(100vw-1rem))] gap-2" onSubmit={(e) => (e.preventDefault(), hear(words))}>
                <input ref={field} value={words} onChange={(e) => setWords(e.target.value)} maxLength={300} enterKeyHint="send" autoComplete="off" data-testid="phi-words" aria-label={en ? "Say something to Phi" : "ফাইকে কিছু বলো"} placeholder={en ? "Say something, or ask why" : "কিছু বলো, বা জিজ্ঞেস করো কেন"} className="min-h-[48px] min-w-0 flex-1 rounded-full border border-line bg-surface px-4 text-lg" />
                <button type="submit" className={BUTTON} data-testid="phi-send">{en ? "Say" : "বলো"}</button>
                <button type="button" className={BUTTON} data-testid="phi-ask" onClick={ask}>{en ? "Ask Phi" : "ফাইকে জিজ্ঞেস করো"}</button>
              </form>
            )}
            <div className="flex items-center justify-center gap-2.5">
              <button type="button" className={BUTTON} data-testid="phi-jump" onClick={() => jumpOnto(planet)}>{done.length ? (en ? "Jump again" : "আবার লাফ") : en ? "Jump" : "লাফ"}</button>
              {!quiet && <button type="button" className={`${BUTTON} motion-reduce:hidden`} data-testid="phi-spark-go" disabled={glows} onClick={() => hands.current?.spark()}>{en ? "Spark" : "আলো"}</button>}
              <button type="button" className={BUTTON} data-testid="phi-talk" aria-expanded={talks} onClick={() => setTalks(!talks)}>{en ? "Talk" : "কথা বলো"}</button>
              <VoiceButton small lines={line ? [line.en] : []} tongue="en" className="!h-11 !w-11 !rounded-full bg-surface/95" />
            </div>
          </div>
        </>
      )}
      <div ref={cloud} role="status" aria-live="polite" data-testid="phi-bubble" className={`pointer-events-none fixed left-0 top-0 z-50 w-max max-w-[min(16rem,calc(100vw-1.5rem))] rounded-2xl border border-action bg-surface px-4 py-2 text-lg leading-snug transition-opacity duration-150 ${line ? "" : "opacity-0"}`}>
        {line && word(line, language)}
      </div>
    </div>
  );
}
