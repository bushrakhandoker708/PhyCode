import { useCallback, useEffect, useRef, useState } from "react";
import type { Clock } from "@/labs/clock";
import type { Run } from "@/labs/physics";
import { CrashSound, hasSound } from "@/labs/sound";

const OFF = "phycode-sound-off";

/** The sound of a world, where it has one. `wake` belongs into the press that starts a run. */
export const useSound = (id: string, clock: Clock, run: Run) => {
  const has = hasSound(id);
  const sound = useRef<CrashSound | null>(null);
  const [on, setOn] = useState(true);
  useEffect(() => setOn(localStorage.getItem(OFF) !== "yes"), []);
  useEffect(() => {
    if (!has) return;
    const made = (sound.current = new CrashSound(clock));
    return () => (made.dispose(), void (sound.current = null));
  }, [has, clock]);
  useEffect(() => {
    if (sound.current) sound.current.run = run;
  }, [run, has, clock]);
  useEffect(() => sound.current?.set(on), [on, has, clock]);
  const wake = useCallback(() => sound.current?.wake(), []);
  const toggle = useCallback(() => {
    setOn((was) => {
      try {
        if (was) localStorage.setItem(OFF, "yes");
        else localStorage.removeItem(OFF);
      } catch {}
      return !was;
    });
  }, []);
  return { has, on, toggle, wake };
};
