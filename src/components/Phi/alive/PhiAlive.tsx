import React, { useCallback, useEffect, useRef, useState } from "react";
import { ACTS, jumpOn, PLANETS, sayFor, TALL, type Act, type Emotion, type Part, type Planet, type Say } from "@/phi/alive";
import { hush, level, remark, stop } from "@/phi/voice";
import type { Lang, T } from "@/phi/words";
import { useQuill } from "../PhiProvider";
import { useVoice } from "../Voice";
import { Body, calm, ROOM } from "./body";

/**
 * Phi on the page itself. Small and quiet in its corner; after a tap it comes forward and can be touched, pulled, carried and dropped.
 * It lies over the page and changes nothing in it: the page scrolls, and every button outside the bird stays reachable.
 */
const word = (text: T, language: Lang) => (language === "en" || !text.bn ? text.en : text.bn);
const NAP = 45;
const KEYS: Record<string, Part> = { Enter: "head", " ": "head", ArrowUp: "feather", ArrowLeft: "tail", ArrowRight: "wing", ArrowDown: "belly" };
const BUTTON = "min-h-[44px] rounded-full border border-line bg-surface/95 px-4 text-base font-medium hover:border-link hover:text-link";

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
  const { on: voiced } = useVoice();
  const world = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const zone = useRef<SVGSVGElement>(null);
  const cloud = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLButtonElement>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [line, setLine] = useState<T | null>(null);
  const [planet, setPlanet] = useState<Planet>("earth");
  const [jumped, setJumped] = useState<Planet | null>(null);
  const live = useRef({ near, up, tucked, left, quiet, planet, language });
  live.current = { near, up, tucked, left, quiet, planet, language };
  const hands = useRef<{ touch: (part: Part, side?: number) => void; jump: () => void; down: (e: React.PointerEvent) => void } | null>(null);
  const counts = useRef<Partial<Record<Say, number>>>({});
  const gone = useRef<ReturnType<typeof setTimeout>>();

  const say = useCallback((key: Say, always = false) => {
    const n = counts.current[key] ?? 0;
    counts.current[key] = n + 1;
    const text = sayFor(key, n) ?? (always ? sayFor(key, 0) : null);
    if (!text) return;
    setLine((old) => (old && hush(old.en), text));
    stop();
    remark(text.en);
    clearTimeout(gone.current);
    gone.current = setTimeout(() => setLine(null), 2600 + text.en.length * 35);
  }, []);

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
    let state: "stand" | "held" | "fall" | "jump" | "go" = "stand";
    let act: { name: Act; from: number; side: number } | null = null;
    let mood: { emotion: Emotion; until: number } = { emotion: "neutral", until: 0 };
    let now = 0, touched = 0, blink = 2, stretch = 9, glance = 4, tired = 0, asleep = false, excited = 0;
    let look = { x: 0, y: 0 }, mouse: { x: number; y: number; at: number } | null = null;
    let leap: { planet: Planet; from: number; crouch: number; floor: number } | null = null;
    let squash = 1, impact = 0, sizeNow = 0;
    const taps: number[] = [];
    interface Hold { id: number; part: Part; x: number; y: number; at: number; dx: number; dy: number; moved: number; path: number; said: boolean; mode: "press" | "stroke" | "pull" | "carry"; feet: { x: number; y: number }; heading: number | null; turned: number }
    let hold: Hold | null = null;

    const aims = () => {
      const { near, up, tucked, left } = live.current;
      const [w, h] = [document.documentElement.clientWidth, innerHeight];
      const phone = w < 640;
      const tall = near ? Math.min(phone ? 250 : 320, h * 0.38) : phone ? 76 : 104;
      const edge = near ? (phone ? w / 2 : tall * 0.9) : tall * 0.52 + 10;
      const base = left ? edge - (tucked && !near ? tall * 0.6 : 0) : w - edge + (tucked && !near ? tall * 0.6 : 0);
      return { tall, x: near && p.home !== null ? Math.max(tall * 0.45, Math.min(w - tall * 0.45, p.home)) : base, floor: h - (near ? 84 : 16 + up), w, h };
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
      setJumped(null);
      act = null;
      leap = { planet, from: 0, crouch: now, floor: aims().floor };
      state = "jump";
      if (still()) (leap = null), (state = "stand"), setJumped(planet);
    };
    const touch = (part: Part, side = 1) => {
      if (awake()) return;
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
      const [name, words]: [Act, Say] = part === "head" ? ["pat", "hello"] : part === "nose" ? ["boop", "nose"] : part === "cheek" ? ["smile", "cheek"] : part === "feather" ? ["ruffle", "feather"] : part === "tail" ? ["turn", "tail"] : part === "wing" ? ["flutter", "wing"] : ["tickle", "belly"];
      start(name, side);
      if (part === "feather") kick = { x: side * 1.2, z: 0.5, until: now + 0.16 };
      if (part === "tail") pull = { x: -0.9, y: -0.6, until: now + 0.16 };
      say(words);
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
      hold = { id: e.pointerId, part, x: e.clientX, y: e.clientY, at: now, dx: 0, dy: 0, moved: 0, path: 0, said: false, mode: "press", feet: { x: p.x, y: p.y }, heading: null, turned: 0 };
      mouse = { x: e.clientX, y: e.clientY, at: now };
      touched = now;
      if (part === "head" || part === "belly") impact = Math.min(impact, -0.08);
    };
    const move = (e: PointerEvent) => {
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
      if (hold.mode === "stroke" && hold.path > p.tall * 0.25 && !hold.said) (hold.said = true), say("stroke");
      if (hold.mode === "pull" && hold.moved > p.tall * 0.16 && !hold.said) {
        hold.said = true;
        say(hold.part === "tail" ? "tail" : "feather");
        if (hold.part === "tail") start("turn");
      }
    };
    const lift = () => {
      state = "held";
      act = leap = null;
      setJumped(null);
      say("lift");
    };
    const up_ = (e: PointerEvent) => {
      if (!hold || e.pointerId !== hold.id) return;
      const was = hold;
      hold = null;
      touched = now;
      if (was.mode === "press" && now - was.at < 0.6 && e.type === "pointerup") return touch(was.part, was.x > p.x ? 1 : -1);
      if (was.mode === "stroke") return void feel("happy", 1.6);
      if (was.mode === "carry") {
        state = "fall";
        p.home = p.x;
        dizzy = Math.abs(was.turned) > Math.PI * 3.2;
      }
    };
    let dizzy = false;
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up_);
    addEventListener("pointercancel", up_);
    hands.current = { touch: (part, side) => ((touched = now), touch(part, side)), jump: () => ((touched = now), jump()), down };

    const place = (tall: number, h: number, floor: number) => {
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
      const high = Math.max(0, floor - p.y) / tall;
      if (shade.current) {
        shade.current.style.transform = `translate3d(${p.x - tall * 0.4}px,${floor - tall * 0.05}px,0) scale(${1 + high * 0.35})`;
        shade.current.style.width = `${tall * 0.8}px`;
        shade.current.style.height = `${tall * 0.1}px`;
        shade.current.style.opacity = String(0.55 * Math.exp(-high * 1.6));
      }
      if (cloud.current) {
        const wide = document.documentElement.clientWidth;
        const [bw, bh] = [cloud.current.offsetWidth, cloud.current.offsetHeight];
        const toRight = p.x < wide / 2;
        const bx = wide < 640 ? p.x - bw / 2 : toRight ? p.x + tall * 0.4 : p.x - tall * 0.4 - bw;
        const by = wide < 640 ? p.y - tall * 1.06 - bh : p.y - tall * 0.82 - bh / 2;
        cloud.current.style.transform = `translate3d(${Math.max(10, Math.min(wide - bw - 10, bx))}px,${Math.max(8, Math.min(h - bh - 8, by))}px,0)`;
      }
    };

    const tick = (stamp: number) => {
      frame = requestAnimationFrame(tick);
      const { near, planet } = live.current;
      const busy = near || hold || state !== "stand" || act || Math.abs(p.tall - aims().tall) > 1;
      // The small one is drawn less often, and a sleeping one less again.
      if (!busy && stamp - drawn < (asleep ? 90 : 38)) return;
      const dt = Math.min(0.05, last ? (stamp - last) / 1000 : 0.016);
      last = drawn = stamp;
      now += dt;
      const calmly = still();
      const { tall, x, floor, w, h } = aims();
      if (!p.tall) Object.assign(p, { tall, x, y: floor });
      const g = (PLANETS[planet].g * p.tall) / TALL;

      // ---- Where it is ----
      const [wasX, wasY] = [p.x, p.y];
      p.tall = calmly ? tall : p.tall + (tall - p.tall) * (1 - Math.exp(-dt * 5));
      if (state === "held" && hold) {
        // It hangs a little behind the finger.
        const ease = calmly ? 1 : 1 - Math.exp(-dt * 16);
        p.x += (hold.feet.x + hold.dx - p.x) * ease;
        p.y += (Math.min(floor, hold.feet.y + hold.dy) - p.y) * ease;
        p.x = Math.max(p.tall * 0.3, Math.min(w - p.tall * 0.3, p.x));
        p.y = Math.max(p.tall * 0.9, p.y);
        if (dt) (p.vx = p.vx * 0.7 + ((p.x - wasX) / dt) * 0.3), (p.vy = p.vy * 0.7 + ((p.y - wasY) / dt) * 0.3);
      } else if (state === "fall") {
        // Let go: it falls as everything falls on this planet, measured in its own height of 30 cm.
        if (calmly) p.y = floor;
        p.y += p.vy * dt + (g * dt * dt) / 2;
        p.vy += g * dt;
        p.x += p.vx * dt;
        if (p.x < p.tall * 0.4 || p.x > w - p.tall * 0.4) (p.x = Math.max(p.tall * 0.4, Math.min(w - p.tall * 0.4, p.x))), (p.vx *= -0.4);
        if (p.y >= floor) {
          const hard = p.vy / p.tall;
          p.y = floor;
          impact = -Math.min(0.26, 0.06 + hard * 0.035);
          if (hard > 3.2 && !calmly) (p.vy *= -0.24), (p.vx *= 0.5);
          else {
            state = "stand";
            p.vx = p.vy = 0;
            p.home = p.x;
            start(dizzy ? "shake" : "land");
            say(dizzy ? "spin" : "land");
            dizzy = false;
          }
        }
      } else if (state === "jump" && leap) {
        const t = now - leap.crouch;
        if (t > 0.34) {
          leap.from ||= now;
          const flight = jumpOn(leap.planet);
          const s = now - leap.from;
          p.y = leap.floor - (flight.at(Math.min(s, flight.time)) / TALL) * p.tall;
          p.vy = (p.y - wasY) / Math.max(dt, 0.001);
          if (s >= flight.time) {
            state = "stand";
            p.y = leap.floor;
            p.vy = 0;
            impact = -0.2;
            setJumped(leap.planet);
            if (leap.planet !== "earth") say("moon", leap.planet === "moon");
            feel(leap.planet === "earth" ? "proud" : "excited", 1.6);
            leap = null;
          }
        }
      } else {
        p.x = calmly ? x : p.x + (x - p.x) * (1 - Math.exp(-dt * 5.5));
        if (p.vy || p.y < floor - 1) {
          p.vy += p.tall * 9 * dt;
          p.y = Math.min(floor, p.y + p.vy * dt);
          if (p.y >= floor) (p.vy = 0), (impact = -0.12);
        } else p.y = calmly ? floor : p.y + (floor - p.y) * (1 - Math.exp(-dt * 7));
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
      if (seen) (look = { x: Math.max(-1, Math.min(1, (mouse!.x - head.x) / (p.tall * 0.9))), y: Math.max(-1, Math.min(1, (head.y - mouse!.y) / (p.tall * 0.9))) }), (glance = now + 3);
      else if (now > glance && !calmly) {
        // Nobody is near: a look around, and then back to the person in front of the screen.
        look = Math.abs(look.x) > 0.1 ? { x: 0, y: 0 } : { x: (Math.random() - 0.5) * 1.4, y: (Math.random() - 0.3) * 0.7 };
        glance = now + 1.6 + Math.random() * 4;
      }
      wish.look = { ...look };
      if (!calmly && now > blink) {
        if (now > blink + 0.13) blink = now + 2 + Math.random() * 4;
        else wish.blink = 1;
      }
      let emotion: Emotion = now < mood.until ? mood.emotion : excited > 0.75 ? "playful" : seen && near ? "curious" : "neutral";
      if (state === "stand" && !act && !hold && !calmly) {
        if (now > stretch) (wish.wing = -1), now > stretch + 0.7 && (stretch = now + 11 + Math.random() * 10);
        if (!asleep && idle > NAP && !tired) (tired = now), start("yawn"), near && say("doze", true);
        if (tired && idle < NAP) tired = 0;
        if (tired && now - tired > 2.4) (asleep = true), (tired = 0);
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
          Object.assign(wish, { yaw: m.yaw ?? 0, roll: m.roll ?? 0, pitch: m.pitch ?? 0, flap: m.flap ?? 0, wing: wish.wing + (m.wing ?? 0), cross: m.cross ?? 0, beak: m.beak ?? 0, crest: m.crest ?? null, blink: Math.max(wish.blink, m.blink ?? 0) });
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
          squash = 0.95;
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
        wish.roll = Math.max(-0.7, Math.min(0.7, -speed.x * 0.16));
        wish.wing = -0.35;
        squash = 1.06;
      } else if (state === "fall") (emotion = "surprised"), (wish.hang = 1), (wish.flap = 1), (squash = 1.07);
      else if (state === "jump" && leap) {
        // Pressed together before it leaves the ground, long while it rises, and the wings help it to land.
        if (!leap.from) (squash = 0.78), (emotion = "focused"), (wish.wing = 0.5), (wish.look = { x: 0, y: 1 });
        else (squash = p.vy < 0 ? 1.1 : 1.02), (emotion = "excited"), (wish.hang = 0.6), (wish.wing = -0.6), (wish.flap = leap.planet === "earth" ? 0 : 0.25);
      }
      impact *= Math.exp(-dt * 9);
      wish.squash = squash + impact;
      wish.emotion = emotion;
      const loud = level();
      if (loud) wish.beak = Math.max(wish.beak, loud * 0.17), (wish.head.nod += loud * 0.05);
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
        frame = requestAnimationFrame(tick);
      },
      (error) => (console.warn("The living Phi could not be loaded.", error), dead || failed())
    );
    const lost = () => failed();
    el.addEventListener("webglcontextlost", lost);
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      el.removeEventListener("webglcontextlost", lost);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up_);
      removeEventListener("pointercancel", up_);
      clearTimeout(gone.current);
      stop();
      body.dispose();
      el.remove();
    };
  }, [dock, failed, say]);

  const forward = () => {
    setNear(true);
    say("hello", true);
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }));
  };
  const away = useCallback(() => {
    setNear(false);
    setLine(null);
    setJumped(null);
    stop();
    requestAnimationFrame(() => dock.current?.focus({ preventScroll: true }));
  }, [dock]);
  useEffect(() => {
    if (!near) return;
    const press = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && away();
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, [near, away]);

  const flight = jumped && jumpOn(jumped);
  const en = language === "en";
  return (
    <>
      <div ref={shade} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-40 rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.85),transparent)]" style={{ width: 0 }} />
      <div ref={world} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-40 ${ready ? "" : "opacity-0"}`} />
      {!near && <button ref={dock} type="button" data-phi="dock" onClick={forward} aria-label="Open Phi, learning companion" aria-keyshortcuts="Alt+Shift+P" title="Phi" style={{ transform: up || tucked ? `translate(${tucked ? (left ? "-55%" : "55%") : "0"}, ${-up}px)` : undefined }} className={`fixed bottom-4 z-40 h-[60px] w-[52px] rounded-full sm:h-[84px] sm:w-[70px] ${left ? "left-[23px] sm:left-[29px]" : "right-[23px] sm:right-[29px]"}`} />}
      {near && (
        <>
          <button ref={main} type="button" data-testid="phi-body" className="pointer-events-none fixed left-0 top-0 z-40 rounded-[50%]"
            aria-label={en ? "Phi. Press Enter to pat its head, or an arrow key to touch its feather, tail, wing or belly." : "ফাই। মাথায় হাত দিতে Enter চাপো, আর ঝুঁটি, লেজ, ডানা বা পেট ছুঁতে তীর চাপো।"}
            onKeyDown={(e) => KEYS[e.key] && (e.preventDefault(), hands.current?.touch(KEYS[e.key]))} onClick={(e) => e.detail === 0 && hands.current?.touch("head")} />
          {/* Three shapes as large as the bird take the finger. Everything around them belongs to the page. */}
          <svg ref={zone} viewBox="0 0 100 100" aria-hidden="true" data-testid="phi-touch" className="pointer-events-none fixed left-0 top-0 z-40 select-none" onPointerDown={(e) => hands.current?.down(e)}>
            <g fill="transparent" style={{ pointerEvents: "all", touchAction: "none", cursor: "grab" }}>
              <ellipse cx="50" cy="55.5" rx="17" ry="21" />
              <ellipse cx="44" cy="27" rx="9" ry="15" transform="rotate(-24 44 27)" />
              <ellipse cx="32" cy="74" rx="10" ry="8" transform="rotate(-38 32 74)" />
            </g>
          </svg>
          <div className="fixed inset-x-0 bottom-3 z-40 mx-auto flex w-fit max-w-[calc(100vw-1rem)] flex-wrap items-center justify-center gap-2" data-testid="phi-bar">
            <button type="button" className={BUTTON} data-testid="phi-jump" onClick={() => hands.current?.jump()}>{en ? "Jump" : "লাফ দাও"}</button>
            <button type="button" className={BUTTON} data-testid="phi-ask" onClick={ask}>{en ? "Ask Phi" : "ফাইকে জিজ্ঞেস করো"}</button>
            <button type="button" className={BUTTON} data-testid="phi-away" onClick={away} aria-label={en ? "Send Phi back to its corner" : "ফাইকে কোণে ফেরত পাঠাও"}>✕</button>
          </div>
        </>
      )}
      <div ref={cloud} role="status" aria-live="polite" data-testid="phi-bubble" className={`pointer-events-none fixed left-0 top-0 z-50 w-max max-w-[min(15rem,calc(100vw-1.5rem))] rounded-2xl border border-action bg-surface px-4 py-2 text-lg leading-snug transition-opacity duration-150 ${line ? "" : "opacity-0"}`}>
        {line && word(line, language)}
      </div>
      {flight && <p className="sr-only" role="status">{`${PLANETS[jumped!].name.en}: ${(flight.height * 100).toFixed(1)} cm, ${flight.time.toFixed(2)} s`}</p>}
      <span hidden data-voiced={voiced} data-planet={planet} />
    </>
  );
}
