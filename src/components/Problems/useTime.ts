import { useEffect, useState } from "react";
import type { Clock } from "@/labs/clock";

/** The time of a clock, for a component that draws with it. */
export function useTime(clock: Clock) {
  const [time, setTime] = useState(clock.time);
  useEffect(() => {
    setTime(clock.time);
    return clock.listen((c) => setTime(c.time));
  }, [clock]);
  return time;
}
