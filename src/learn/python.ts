/** Runs a student's function with Skulpt, a Python made for the browser, in a worker. The code never reaches the server. */
export type PythonResult = { values: number[] } | { error: string; line?: number };

const LIMIT_MS = 6000;
let worker: Worker | null = null;
let serial = 0;

export function runPython(source: string, fn: string, points: number[][]): Promise<PythonResult> {
  return new Promise((resolve) => {
    const id = ++serial;
    worker ??= new Worker("/python-worker.js");
    const mine = worker;
    const finish = (result: PythonResult) => {
      clearTimeout(timer);
      mine.removeEventListener("message", onMessage);
      mine.removeEventListener("error", onError);
      resolve(result);
    };
    // A worker that hangs or fails is replaced at the next run.
    const giveUp = (error: string) => {
      mine.terminate();
      if (worker === mine) worker = null;
      finish({ error });
    };
    const onMessage = ({ data }: MessageEvent) => {
      if (data.id === id) finish(data.result);
    };
    const onError = () => giveUp("Python could not start. Reload the page and try again.");
    const timer = setTimeout(() => giveUp("Your code ran past the time limit."), LIMIT_MS);
    mine.addEventListener("message", onMessage);
    mine.addEventListener("error", onError);
    mine.postMessage({ id, source, fn, points });
  });
}
