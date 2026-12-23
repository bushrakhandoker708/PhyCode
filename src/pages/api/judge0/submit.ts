import type { NextApiRequest, NextApiResponse } from "next";
import { judge0, judge0Configured, RunnerError } from "@/lib/judge0Server";
import { callerOf, sameSite } from "@/lib/caller";
import { quota } from "@/lib/quota";
import { clientOf, createLimiter, withinDailyLimit } from "@/lib/rateLimit";
import { createHash } from "node:crypto";

export const config = { api: { bodyParser: { sizeLimit: "1mb" } } };

const CPP = 54;
const MAX_CODE = 100_000;
const MAX_TEXT = 200_000;

const allowed = createLimiter(20);
// One press of Submit sends the same code once for each test case. Together they count as one run.
const runs = new Map<string, { until: number; cases: number }>();
const CASES = 20;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }
  const { source_code, language_id, stdin = "", expected_output = "" } = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  if (typeof source_code !== "string" || !source_code.trim()) return res.status(400).json({ error: "Write some code first." });
  if (language_id !== CPP) return res.status(400).json({ error: "Only C++ can run here." });
  if (typeof stdin !== "string" || typeof expected_output !== "string") return res.status(400).json({ error: "The test input is not valid." });
  if (source_code.length > MAX_CODE || stdin.length > MAX_TEXT || expected_output.length > MAX_TEXT)
    return res.status(413).json({ error: "The code or its input is too large." });

  if (judge0Configured) {
    // Every run can cost money, so it needs an account. lib/quota.ts holds the numbers.
    if (!sameSite(req)) return res.status(403).json({ error: "Run your code from the PhyCode page." });
    const caller = await callerOf(req, res);
    if (!caller || caller.role === "guest") return res.status(401).json({ error: "Sign in to run C++. Your code stays here." });
    if (!allowed(clientOf(req))) return res.status(429).json({ error: "Too many runs. Wait a minute, then try again." });
    if (!withinDailyLimit()) return res.status(429).json({ error: "The code runner has reached its limit for today. Your code is still saved." });
    const now = Date.now();
    runs.forEach(({ until }, old) => until < now && runs.delete(old));
    const id = `${caller.id}:${createHash("sha256").update(source_code).digest("hex")}`;
    const run = runs.get(id);
    if (run && run.cases > 0) run.cases--;
    else {
      const permit = quota().reserve(caller, "code", 0);
      if (!permit.ok) {
        res.setHeader("Retry-After", String(Math.max(1, Math.ceil((permit.retryAt - Date.now()) / 1000))));
        return res.status(429).json({ error: permit.why === "day" ? "You have used today's C++ runs. Your code is still saved. Python in the code checker has no limit." : "Too many runs. Wait a minute, then try again." });
      }
      permit.settle({ dollars: 0, counts: true });
      runs.set(id, { until: now + 10 * 60_000, cases: CASES - 1 });
    }
  }

  try {
    const data = await judge0("/submissions?base64_encoded=false&wait=false", {
      source_code,
      language_id,
      stdin,
      cpu_time_limit: 2,
      memory_limit: 128000,
      wall_time_limit: 5,
      enable_per_process_and_thread_time_limit: true,
      enable_per_process_and_thread_memory_limit: true,
      ...(expected_output.trim() ? { expected_output: expected_output.trim() } : {}),
    });
    if (typeof data.token !== "string") throw new RunnerError(502, "The code runner did not accept this run. Please try again.");
    return res.status(200).json({ token: data.token });
  } catch (error) {
    const known = error instanceof RunnerError ? error : new RunnerError(500, "Something went wrong on our side. Please try again.");
    return res.status(known.status).json({ error: known.message });
  }
}
