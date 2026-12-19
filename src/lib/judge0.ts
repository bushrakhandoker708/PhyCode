// Browser side of the code runner. Student code goes to our API route, then to Judge0.
// It never runs on the PhyCode server.

import { auth } from "@/firebase/firebase";

export interface TestCase {
  id?: string;
  inputText: string;
  outputText: string;
  explanation?: string;
}

export interface SubmissionResult {
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  status?: { id: number; description: string } | null;
  time?: string | null;
  memory?: number | null;
}

export type Verdict = "passed" | "wrong" | "compile" | "runtime" | "time-limit" | "ran";

export interface CaseReport {
  verdict: Verdict;
  result: SubmissionResult;
}

export const CPP = 54;
const TOTAL_WAIT = 45000;

/** Compares output word by word. Spacing, letter case and number format do not matter. */
export function validateOutput(actual: string, expected: string): boolean {
  const normalize = (value: string) =>
    value
      .trim()
      .split(/\s+/)
      .map((word) => (/^-?\d+(\.\d*)?$/.test(word) ? String(parseFloat(word)) : word.toLowerCase()))
      .join(" ");
  return normalize(actual) === normalize(expected);
}

export function validateCode(code: string): string | null {
  if (!code.trim()) return "Write some code first.";
  if (!/\bmain\s*\(/.test(code)) return "Your C++ program needs a main function, such as int main().";
  if (code.length > 100000) return "Your code is too long to run. Keep it under 100,000 characters.";
  return null;
}

async function request(url: string, init: RequestInit): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new Error("We could not reach PhyCode. Check your connection and try again.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(typeof data.error === "string" ? data.error : "The code runner is not available right now.") as Error & { retry?: boolean };
    error.retry = response.status >= 500;
    throw error;
  }
  return data;
}

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(new DOMException("Stopped", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });

async function waitForResult(token: string, signal: AbortSignal): Promise<SubmissionResult> {
  const end = Date.now() + TOTAL_WAIT;
  let delay = 800;
  let failures = 0;
  while (Date.now() < end) {
    await pause(delay, signal);
    delay = Math.min(delay * 1.4, 4000);
    try {
      const result = (await request(`/api/judge0/result?token=${encodeURIComponent(token)}`, { signal })) as SubmissionResult;
      failures = 0;
      if (result.status && result.status.id > 2) return result; // 1 is queued, 2 is running
    } catch (error) {
      if (signal.aborted || !(error as { retry?: boolean }).retry || ++failures >= 3) throw error;
    }
  }
  throw new Error("The code runner did not finish in time. Please try again.");
}

/** Proves to our server who is asking. Firebase renews the proof by itself. */
export async function signedIn(): Promise<Record<string, string>> {
  const token = await auth?.currentUser?.getIdToken().catch(() => null);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Runs the code once. Throws only if the runner itself fails, never because the code is wrong. */
export async function runCase(code: string, test: TestCase | null, signal: AbortSignal): Promise<CaseReport> {
  const expected = test?.outputText.trim() ?? "";
  const { token } = await request("/api/judge0/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await signedIn()) },
    body: JSON.stringify({ source_code: code, language_id: CPP, stdin: test?.inputText.trim() ?? "", expected_output: expected }),
    signal,
  });
  const result = await waitForResult(String(token), signal);
  const status = result.status?.id ?? 0;
  if (status === 5) return { verdict: "time-limit", result };
  if (status === 6) return { verdict: "compile", result };
  if (status >= 7 && status <= 12) return { verdict: "runtime", result };
  if (status !== 3 && status !== 4) throw new Error("The code runner had an internal problem. Please try again.");
  if (!test) return { verdict: "ran", result };
  return { verdict: validateOutput(result.stdout ?? "", expected) ? "passed" : "wrong", result };
}
