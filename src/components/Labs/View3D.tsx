import React, { useEffect, useRef, useState } from "react";
import type { Clock } from "@/labs/clock";
import { firstQuality, Stage, type Insets } from "@/labs/three/stage";
import type { Look, MakeWorld, Tell, World } from "@/labs/three/world";

const WORLDS: Record<string, () => Promise<MakeWorld>> = {
  projectile: () => import("@/labs/three/worlds/projectile").then((m) => m.projectile),
  "kinetic-energy": () => import("@/labs/three/worlds/kinetic-energy").then((m) => m.kineticEnergy),
  momentum: () => import("@/labs/three/worlds/billiards").then((m) => m.billiards),
  "second-law": () => import("@/labs/three/worlds/second-law").then((m) => m.secondLaw),
  "orbital-speed": () => import("@/labs/three/worlds/space").then((m) => m.orbital),
  gravity: () => import("@/labs/three/worlds/space").then((m) => m.gravity),
  attraction: () => import("@/labs/three/worlds/space").then((m) => m.attraction),
  pressure: () => import("@/labs/three/worlds/water").then((m) => m.pressure),
  buoyancy: () => import("@/labs/three/worlds/water").then((m) => m.buoyancy),
  velocity: () => import("@/labs/three/worlds/track").then((m) => m.track),
  "latest-brake": () => import("@/labs/three/worlds/brake").then((m) => m.brake),
  "car-and-truck": () => import("@/labs/three/worlds/push").then((m) => m.push),
  displacement: () => import("@/labs/three/worlds/track").then((m) => m.track),
};
export const hasWorld = (id: string) => id in WORLDS;

const TONES = { gold: "bg-paper/45 text-link", plain: "bg-paper/45 text-ink", faint: "bg-paper/30 text-muted" };

/** Opens one world on a canvas and closes it again. All numbers come from outside. */
const View3D: React.FC<{ id: string; look: Look; clock: Clock; tell: Tell; insets: Insets; onFail: () => void; turn: React.MutableRefObject<{ straighten: () => void; nudge: (yaw: number, pitch: number, zoom?: number) => void } | null>; clear?: React.RefObject<HTMLElement> }> = ({ id, look, clock, tell, insets, onFail, turn, clear }) => {
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const open = useRef<{ stage: Stage; world: World } | null>(null);
  const live = useRef({ look, tell, insets, onFail, clear });
  live.current = { look, tell, insets, onFail, clear };

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let gone = false;
    let stage: Stage | null = null;
    setReady(false);
    const fail = (error?: unknown) => {
      if (gone) return;
      if (error) console.warn("The 3D world could not open, so the 2D view is shown.", error);
      live.current.onFail();
    };
    const work = async () => {
      stage = new Stage(element, firstQuality(), () => fail());
      const s = stage;
      const world = await (await WORLDS[id]())(s, { change: (a, b) => live.current.tell.change(a, b), guess: (a) => live.current.tell.guess(a), guess2: (a) => live.current.tell.guess2(a), goal: (a) => live.current.tell.goal(a) });
      if (gone) return;
      world.set(live.current.look);
      s.setInsets(live.current.insets);
      s.shot = () => world.shot(clock.time, clock.playing);
      const drawTags = () => {
        const box = tags.current;
        if (!box) return;
        const list = world.labels(clock.time, clock.playing);
        while (box.children.length < list.length) box.appendChild(document.createElement("span"));
        // A box that lies over the picture, in the same frame. Labels go below it.
        const over = live.current.clear?.current;
        const placed: { x: number; y: number; half: number; high: number }[] = [];
        Array.from(box.children).forEach((child, i) => {
          const tag = child as HTMLElement;
          const label = list[i];
          const at = label && s.project(label.at);
          tag.hidden = !at;
          if (!at) return;
          tag.className = `absolute left-0 top-0 whitespace-nowrap rounded-sm px-1.5 py-0.5 font-mono font-semibold ${box.clientWidth >= 1000 ? "text-xl" : box.clientWidth >= 560 ? "text-base" : "text-sm"} [text-shadow:0_1px_3px_rgb(0_0_0/0.8)] ${TONES[label.tone ?? "plain"]}`;
          const text = at.x < 0 ? `‹ ${label.text}` : at.x > box.clientWidth ? `${label.text} ›` : label.text;
          if (tag.textContent !== text) tag.textContent = text;
          // A label near the edge moves inwards, so that it can be read. One that is far outside is left out, and an arrow shows the side.
          const half = tag.offsetWidth / 2 + 6;
          if (at.x < -160 || at.x > box.clientWidth + 160) return void (tag.hidden = true);
          const x = Math.min(box.clientWidth - half, Math.max(half, at.x));
          // It stays under the heading and above the controls.
          const { top, bottom } = live.current.insets;
          if (at.y > box.clientHeight - bottom + 30) return void (tag.hidden = true);
          // Two labels never cover each other: the later one moves above.
          const high = tag.offsetHeight;
          let y = Math.max(top + 14, at.y);
          for (const other of [...placed].sort((a, b) => b.y - a.y)) if (Math.abs(other.x - x) < other.half + half - 8 && y > other.y - other.high - 2 && y - high < other.y + 2) y = other.y - other.high - 3;
          if (over && over.offsetWidth && x + half > over.offsetLeft && x - half < over.offsetLeft + over.offsetWidth && y - high < over.offsetTop + over.offsetHeight + 4 && y > over.offsetTop) {
            y = over.offsetTop + over.offsetHeight + 6 + high;
            for (const other of [...placed].sort((a, b) => a.y - b.y)) if (Math.abs(other.x - x) < other.half + half - 8 && y > other.y - other.high - 2 && y - high < other.y + 2) y = other.y + high + 3;
          }
          placed.push({ x, y, half, high });
          tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
        });
      };
      s.onFrame = (dt) => {
        const more = world.frame(clock.time, clock.playing, dt);
        requestAnimationFrame(drawTags);
        return more;
      };
      await s.warm();
      if (gone) return;
      open.current = { stage: s, world };
      turn.current = s;
      // For measurements in the tests.
      (window as unknown as { phycodeLab?: Stage }).phycodeLab = s;
      setReady(true);
    };
    work().catch(fail);
    const stopListening = clock.listen(() => stage?.draw());
    return () => {
      gone = true;
      stopListening();
      open.current = null;
      turn.current = null;
      stage?.dispose();
      delete (window as unknown as { phycodeLab?: Stage }).phycodeLab;
    };
  }, [id, clock, turn]);

  useEffect(() => {
    if (!open.current) return;
    open.current.world.set(look);
    open.current.stage.draw();
  }, [look, ready]);
  useEffect(() => open.current?.stage.setInsets(insets), [insets, ready]);

  return (
    <div className="absolute inset-0" data-testid="view-3d" data-ready={ready}>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-500 ${ready ? "" : "opacity-0"}`} />
      <div ref={tags} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" />
      {!ready && <p className="absolute inset-0 grid place-items-center text-lg text-muted" role="status">Opening the world…</p>}
    </div>
  );
};

export default View3D;
