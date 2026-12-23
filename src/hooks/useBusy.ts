import { useCallback, useRef, useState } from "react";

/**
 * Lets one action run at a time. `start` returns false if one is already running.
 * The ref matters: two quick clicks both arrive before React has drawn the disabled button.
 */
export function useBusy() {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const start = useCallback(() => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    return true;
  }, []);
  const stop = useCallback(() => {
    running.current = false;
    setBusy(false);
  }, []);
  return { busy, start, stop };
}
