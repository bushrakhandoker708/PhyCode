import React, { useEffect, useRef, useState } from "react";
import type { Road } from "@/investigate/stop";
import { ROAD_CHANGES, roadTwin } from "@/investigate/whatif";
import { OPTION } from "./frame";
import type { Drive } from "./StopCar";

/** The run that failed again, and in the next lane the same run with one thing changed. */
const WhatIfRoad: React.FC<{ road: Road; wait: number; drive: Drive; name?: string }> = ({ road, wait, drive, name = "Your run" }) => {
  const [id, setId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLElement>(null);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => void (live.current = false);
  }, []);
  const go = (next: string) => {
    const twin = roadTwin(road, wait, next);
    setId(next);
    setBusy(true);
    drive(road, wait, () => {
      if (!live.current) return;
      setBusy(false);
      requestAnimationFrame(() => box.current?.scrollIntoView({ block: "nearest" }));
    }, { wait: twin.theirs.wait, name: twin.change.name, road: twin.theirs.road, reaction: twin.theirs.reaction });
  };
  const twin = id ? roadTwin(road, wait, id) : null;
  return (
    <section ref={box} className="space-y-2" aria-label="What if?" data-testid="whatif">
      <h3 className="text-xl font-semibold text-link">What if …</h3>
      {twin && <p className="text-lg leading-snug" role="status" data-testid="whatif-says">{busy ? "Both start at the same moment." : <>{name} {twin.says[0]}. <strong className="text-link">{twin.change.name}: the car {twin.says[1]}.</strong> {twin.why}</>}</p>}
      <div className="flex flex-wrap gap-2">{ROAD_CHANGES.map((c) => <button key={c.id} type="button" disabled={busy} className={`${OPTION} !min-h-[44px] !py-1 ${id === c.id ? "!border-link text-link" : ""}`} aria-pressed={id === c.id} onClick={() => go(c.id)} data-testid={`whatif-${c.id}`}>{c.ask}</button>)}</div>
    </section>
  );
};
export default WhatIfRoad;
