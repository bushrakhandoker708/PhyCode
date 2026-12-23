// Server only. The key never leaves the API routes.
const host = process.env.RAPIDAPI_HOST || "judge0-ce.p.rapidapi.com";
const key = (process.env.RAPIDAPI_KEY || "").trim();

export const judge0Configured = Boolean(key) && !/^your-/i.test(key);

export class RunnerError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    Object.setPrototypeOf(this, RunnerError.prototype);
  }
}

/** One request to Judge0. Every failure becomes a RunnerError with text that is safe to show. */
export async function judge0(path: string, body?: unknown): Promise<Record<string, unknown>> {
  if (!judge0Configured) throw new RunnerError(503, "The code runner is not set up on this server. Your code is still saved.");
  let response: Response;
  try {
    // JUDGE0_URL lets the tests use a local stand-in.
    response = await fetch(`${process.env.JUDGE0_URL || `https://${host}`}${path}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "x-rapidapi-key": key, "x-rapidapi-host": host },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(10000),
    });
  } catch (error) {
    const slow = error instanceof Error && error.name === "TimeoutError";
    throw new RunnerError(slow ? 504 : 502, slow ? "The code runner took too long to answer. Please try again." : "We could not reach the code runner. Please try again.");
  }
  const data = await response.json().catch(() => null);
  if (response.ok && data && typeof data === "object") return data;

  console.error(`Judge0 answered ${response.status}`);
  if (response.status === 429) throw new RunnerError(429, "The code runner is busy. Wait a minute, then try again.");
  if (response.status === 404) throw new RunnerError(404, "This submission was not found. Please run your code again.");
  if (response.status === 401 || response.status === 403) throw new RunnerError(503, "The code runner refused this server's key. Your code is still saved.");
  throw new RunnerError(502, "The code runner is not available right now. Please try again later.");
}
