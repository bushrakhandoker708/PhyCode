import type { NextApiRequest, NextApiResponse } from "next";
import { judge0, judge0Configured, RunnerError } from "@/lib/judge0Server";
import { clientOf, createLimiter, withinDailyLimit } from "@/lib/rateLimit";

export const config = { api: { bodyParser: { sizeLimit: "1mb" } } };

const CPP = 54;
const MAX_CODE = 100_000;
const MAX_TEXT = 200_000;

// Shared by guests and signed-in students.
const allowed = createLimiter(20);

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
    if (!allowed(clientOf(req))) return res.status(429).json({ error: "Too many runs. Wait a minute, then try again." });
    if (!withinDailyLimit()) return res.status(429).json({ error: "The code runner has reached its limit for today. Your code is still saved." });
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
