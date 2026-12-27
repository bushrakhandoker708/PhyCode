import React, { useEffect, useRef, useState } from "react";
import type { Clock } from "@/labs/clock";
import type { Trace } from "@/labs/search";
import { firstQuality, Stage } from "@/labs/three/stage";
import type { Moon } from "@/labs/three/worlds/rover";
import type { Companion } from "@/labs/three/quill";
import type { Cell, Grid } from "@/mission/rover";

export interface MoonLook {
  now: Trace;
  others: Trace[];
  rocks: Cell[];
  prices: boolean;
  view: "map" | "ride";
}

/** Opens the Moon on a canvas and closes it again. Every number comes from outside. */
const RoverView: React.FC<{ map: { grid: Grid; height: number[][]; start: Cell; goal: Cell }; look: MoonLook; clock: Clock; /** What the clock shows: squares examined, and the share of the route that is driven. */ at: () => [number, number]; press: (cell: Cell) => void; onFail: () => void; hand: React.MutableRefObject<Stage | null>; phi: Companion | null }> = ({ map, look, clock, at, press, onFail, hand, phi }) => {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const moon = useRef<Moon | null>(null);
  const live = useRef({ look, at, press, onFail });
  live.current = { look, at, press, onFail };
  useEffect(() => {
    let gone = false;
    let stage: Stage | null = null;
    const fail = (error?: unknown) => {
      if (gone) return;
      if (error) console.warn("The 3D Moon could not open, so the flat map is shown.", error);
      live.current.onFail();
    };
    const work = async () => {
      const s = (stage = new Stage(host.current!, firstQuality(), () => fail()));
      const { moonscape } = await import("@/labs/three/worlds/rover");
      const made = await moonscape(s, map, (cell) => live.current.press(cell));
      if (gone) return;
      const { now, others, rocks, prices, view } = live.current.look;
      made.set(now, others, rocks, prices, view);
      s.shot = made.shot;
      s.onFrame = (dt) => made.frame(...live.current.at(), dt);
      await s.warm();
      if (gone) return;
      moon.current = made;
      hand.current = s;
      (window as unknown as { phycodeLab?: Stage }).phycodeLab = s; // For measurements in the tests.
      setReady(true);
    };
    work().catch(fail);
    const quiet = clock.listen(() => stage?.draw());
    return () => {
      gone = true;
      quiet();
      moon.current = null;
      hand.current = null;
      stage?.dispose();
      delete (window as unknown as { phycodeLab?: Stage }).phycodeLab;
      setReady(false);
    };
  }, [map, clock, hand]);
  useEffect(() => {
    moon.current?.set(look.now, look.others, look.rocks, look.prices, look.view);
    hand.current?.draw();
  }, [look, ready, hand]);
  useEffect(() => {
    moon.current?.phi(phi);
    hand.current?.draw();
  }, [phi, ready, hand]);
  return (
    <div className="absolute inset-0" data-testid="moon" data-ready={ready}>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${ready ? "" : "opacity-0"}`} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-lg text-muted" role="status">Opening the Moon…</p>}
    </div>
  );
};
export default RoverView;
