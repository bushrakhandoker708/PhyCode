import type { RunResult } from "./escape.ts";

export interface AnyCase {
  planet?: string;
  args: unknown[];
  trace?: boolean;
  /** For floats(rho): the hidden density of the object. */
  object?: number;
  /** The Last Signal: visit(r, c) is available and its calls are recorded. */
  rover?: boolean;
}

/**
 * Runs a student's mission code in its own worker, in the browser. A new run stops the one before it,
 * so an old run can never write over a newer one.
 */
const LIMIT_MS = 20000;
let current: { worker: Worker; cancel: () => void } | null = null;

export function runMission<R = RunResult>(source: string, fn: string, cases: AnyCase[], maxCalls?: number): Promise<R> {
  current?.cancel();
  return new Promise((resolve) => {
    const worker = new Worker("/mission-worker.js");
    let done = false;
    const finish = (result: R) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      worker.terminate();
      if (current?.worker === worker) current = null;
      resolve(result);
    };
    const timer = setTimeout(() => finish({ error: "Your code ran past the time limit of 20 seconds.", status: "timeout" } as R), LIMIT_MS);
    current = { worker, cancel: () => finish({ error: "Stopped, because a newer run started.", status: "cancelled" } as R) };
    worker.onmessage = ({ data }) => finish(data?.result ?? ({ error: "PhyCode could not read the result of the run.", status: "internal" } as R));
    worker.onerror = () => finish({ error: "Python could not start. Reload the page and try again.", status: "unavailable" } as R);
    worker.postMessage({ id: 1, source, fn, cases, maxCalls });
  });
}
