import React, { useEffect, useRef, useState } from "react";
import type { Way } from "@/labs/circuit";
import type { Companion } from "@/labs/three/quill";
import { firstQuality, Stage } from "@/labs/three/stage";
import type { Bench } from "@/labs/three/worlds/bench";

/** Opens the workbench on a canvas and closes it again. */
const BenchView: React.FC<{ way: Way; cells: number; on: boolean; phi: Companion | null; onFail: () => void }> = ({ way, cells, on, phi, onFail }) => {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const open = useRef<{ stage: Stage; world: Bench } | null>(null);
  const live = useRef({ way, cells, on, phi, onFail });
  live.current = { way, cells, on, phi, onFail };
  useEffect(() => {
    let gone = false;
    let stage: Stage | null = null;
    const fail = (error?: unknown) => {
      if (gone) return;
      if (error) console.warn("The 3D bench could not open, so the drawing is shown.", error);
      live.current.onFail();
    };
    const work = async () => {
      const s = (stage = new Stage(host.current!, firstQuality(), () => fail()));
      const { bench } = await import("@/labs/three/worlds/bench");
      const world = await bench(s);
      if (gone) return;
      const l = live.current;
      world.set(l.way, l.cells, l.on);
      world.phi(l.phi);
      s.shot = world.shot;
      s.onFrame = world.frame;
      await s.warm();
      if (gone) return;
      open.current = { stage: s, world };
      (window as unknown as { phycodeLab?: Stage }).phycodeLab = s; // For measurements in the tests.
      setReady(true);
    };
    work().catch(fail);
    return () => {
      gone = true;
      open.current = null;
      stage?.dispose();
      delete (window as unknown as { phycodeLab?: Stage }).phycodeLab;
    };
  }, []);
  useEffect(() => {
    open.current?.world.set(way, cells, on);
    open.current?.world.phi(phi);
    open.current?.stage.draw();
  }, [way, cells, on, phi, ready]);
  return (
    <div className="absolute inset-0" data-testid="bench" data-ready={ready}>
      <div ref={host} className={`absolute inset-0 transition-opacity duration-300 ${ready ? "" : "opacity-0"}`} />
      {!ready && <p className="absolute inset-0 grid place-items-center text-lg text-muted" role="status">Opening the workbench…</p>}
    </div>
  );
};
export default BenchView;
