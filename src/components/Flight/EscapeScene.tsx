import React, { useEffect, useRef, useState } from "react";
import type { EscapeWorld, Mark, Moment, Phase } from "@/labs/three/escape";
import type { Companion } from "@/labs/three/quill";
import { chooseQuality, firstQuality, Stage, type Insets, type Quality } from "@/labs/three/stage";

export interface Pilot {
  play: (v: number, quick: boolean | number, last: number | null) => void;
  show: (v: number | null) => void;
  skip: () => void;
  quality: (quality: Quality | null) => void;
}
const TONES = { gold: "bg-paper/50 text-link", plain: "bg-paper/50 text-ink", faint: "text-muted", coral: "bg-paper/50 text-[#f4a684]" };

/** The Earth of the home page on a canvas. What is shown is decided outside. */
const EscapeScene: React.FC<{ phase: Phase; marks: Mark[]; science: boolean; insets: Insets; dawn?: boolean; quill?: Companion | null; pilot: React.MutableRefObject<Pilot | null>; onMoment: (m: Moment) => void; onEnd: () => void; onReady: () => void; onFail: () => void }> = (props) => {
  const host = useRef<HTMLDivElement>(null);
  const tags = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const open = useRef<{ stage: Stage; world: EscapeWorld } | null>(null);
  const live = useRef(props);
  live.current = props;
  const { phase, marks, science, insets, pilot, quill = null } = props;

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let gone = false;
    let stage: Stage | null = null;
    const fail = (error?: unknown) => {
      if (gone) return;
      if (error) console.warn("The 3D Earth could not open, so the 2D view is shown.", error);
      live.current.onFail();
    };
    const work = async () => {
      stage = new Stage(element, firstQuality(), () => fail());
      const s = stage;
      const { escapeWorld } = await import("@/labs/three/escape");
      const world = await escapeWorld(s, { moment: (m) => live.current.onMoment(m), end: () => live.current.onEnd() }, live.current.dawn);
      if (gone) return;
      world.set(live.current.phase, live.current.marks, live.current.science);
      s.setInsets(live.current.insets);
      s.shot = world.shot;
      const drawTags = () => {
        const box = tags.current;
        if (!box) return;
        const list = world.tags();
        while (box.children.length < list.length) box.appendChild(document.createElement("span"));
        // A label that would lie on another one is left out. The first ones matter most.
        const taken: { x: number; y: number; w: number }[] = [];
        Array.from(box.children).forEach((child, i) => {
          const tag = child as HTMLElement;
          const at = list[i] && s.project(list[i].at);
          const { top, bottom } = live.current.insets;
          const free = at && at.y > top && at.y < box.clientHeight - bottom + 20;
          tag.hidden = !free;
          if (!at || !free) return;
          tag.className = `absolute left-0 top-0 whitespace-nowrap rounded-sm px-1.5 font-mono text-sm [text-shadow:0_1px_3px_rgb(0_0_0/0.9)] ${TONES[list[i].tone]}`;
          if (tag.textContent !== list[i].text) tag.textContent = list[i].text;
          const w = tag.offsetWidth;
          let [x, y] = [at.x + 16, at.y];
          const foot = list[i].from && s.project(list[i].from!);
          if (foot) {
            // Beyond the head of its arrow, on the line of the arrow.
            const long = Math.hypot(at.x - foot.x, at.y - foot.y) || 1;
            const [ux, uy] = [(at.x - foot.x) / long, (at.y - foot.y) / long];
            let [mx, my] = [at.x + ux * (w / 2 + 10), at.y + uy * 20];
            const back = list[i].behind && s.project(list[i].behind!);
            const way = back ? Math.hypot(back.x - foot.x, back.y - foot.y) : 0;
            if (back && way > 1) {
              const [bx, by] = [(back.x - foot.x) / way, (back.y - foot.y) / way];
              const side = ux * by - uy * bx >= 0 ? 1 : -1;
              const [px, py] = [by * side, -bx * side];
              const short = (w / 2) * Math.abs(px) + 11 * Math.abs(py) + 8 - ((mx - foot.x) * px + (my - foot.y) * py);
              if (short > 0 && ux * bx + uy * by > 0) (mx += px * short), (my += py * short);
            }
            (x = mx - w / 2), (y = my);
          }
          x = Math.max(8, Math.min(box.clientWidth - w - 8, x));
          // Nothing is written over another label.
          if (taken.some((o) => Math.abs(o.y - y) < 22 && x < o.x + o.w + 4 && o.x < x + w + 4)) return void (tag.hidden = true);
          taken.push({ x, y, w });
          tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(0, -50%)`;
        });
      };
      s.onFrame = (dt) => {
        const more = world.frame(dt);
        requestAnimationFrame(drawTags);
        return more;
      };
      await s.warm();
      if (gone) return;
      open.current = { stage: s, world };
      pilot.current = { play: world.play, show: world.show, skip: world.skip, quality: (quality) => (chooseQuality(quality), s.setQuality(quality ?? firstQuality()), s.draw()) };
      // For measurements in the tests.
      (window as unknown as { phycodeLab?: Stage }).phycodeLab = s;
      setReady(true);
      live.current.onReady();
    };
    work().catch(fail);
    return () => {
      gone = true;
      open.current = null;
      pilot.current = null;
      stage?.dispose();
      delete (window as unknown as { phycodeLab?: Stage }).phycodeLab;
    };
  }, [pilot]);
  useEffect(() => open.current?.world.set(phase, marks, science), [phase, marks, science, ready]);
  useEffect(() => open.current?.stage.setInsets(insets), [insets, ready]);
  useEffect(() => open.current?.world.quill(quill), [quill, ready]);

  return (
    <div className="absolute inset-0" data-testid="view-3d" data-ready={ready}>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-1000 ${ready ? "" : "opacity-0"}`} />
      {!ready && (
        <p className="late pointer-events-none absolute top-[42%] px-4 text-center font-mono text-base text-muted max-sm:text-left" style={{ left: insets.left, right: insets.right }} role="status" data-testid="earth-loading">The Earth is on its way…</p>
      )}
      <div ref={tags} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true" />
    </div>
  );
};
export default EscapeScene;
