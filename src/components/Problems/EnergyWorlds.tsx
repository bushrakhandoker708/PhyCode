import React, { useEffect, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import PushFlat from "@/components/Investigate/PushFlat";
import Universes from "@/components/Labs/Universes";
import { askLaw } from "@/investigate/askCode";
import { Clock } from "@/labs/clock";
import { energy, PUSH, type PushRun } from "@/labs/push";
import { useTime } from "./useTime";

/** A car whose push is long enough to see, when the failed test has a very small or very large energy. */
const CAR = { m: 1000, v: 10 };
const NAMES: [string, string] = ["Your formula", "The real car"];
/** The debugger for the kinetic energy problem: a world in which the student's formula is the law, beside the real one. */
const EnergyWorlds: React.FC<{ source: string; args: [number, number] }> = ({ source, args: [m, v] }) => {
  const [open, setOpen] = useState(false);
  const [found, setFound] = useState<Awaited<ReturnType<typeof askLaw>> | null>(null);
  const [clock] = useState(() => new Clock());
  const time = useTime(clock);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => ((live.current = false), clock.dispose());
  }, [clock]);
  const far = energy(m, v) / PUSH;
  const own = far > 0.05 && far < 12;
  const car = own ? { m, v } : CAR;
  const show = async () => {
    setOpen(!open);
    if (open || found) return;
    const got = await askLaw(source, "kinetic_energy", car);
    if (!live.current) return;
    if (typeof got.pair !== "string") {
      clock.set(got.pair.length, got.pair.right.run.short ?? null);
      clock.seek(got.pair.moments[0]?.t ?? got.pair.from);
    }
    setFound(got);
  };
  const pair = found?.pair;
  return (
    <div className="space-y-3" data-testid="energy-worlds">
      <button type="button" className={secondaryAction} aria-expanded={open} onClick={() => void show()} data-testid="energy-worlds-open">{open ? "Hide the two universes" : "Compare your formula with the real car"}</button>
      {open && (!pair ? <p className="text-lg" role="status">Python is asked for every speed…</p> : (
        <div className="space-y-3 rounded border border-white/15 p-3">
          <p className="text-lg">A car of {car.m.toLocaleString("en")} kg at {car.v} m/s pushes a plate that takes 50 kJ on every metre.{own ? "" : " The body of the failed test would push it too little or too far to see, so this is another car."}</p>
          {typeof pair === "string" ? <p className="text-lg" role="status" data-testid="universe-none">{pair}</p> : (
            <>
              {pair.moments.length > 0 && <PushFlat runs={[pair.mine, pair.right].map((w, i) => ({ run: w.run as PushRun, name: NAMES[i] }))} time={time} guess={null} narrow />}
              <Universes pair={pair} clock={clock} names={NAMES} code={found!.code} />
            </>
          )}
        </div>
      ))}
    </div>
  );
};
export default EnergyWorlds;
