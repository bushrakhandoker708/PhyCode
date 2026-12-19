import type { NextApiRequest, NextApiResponse } from "next";
import { judge0, RunnerError } from "@/lib/judge0Server";

const FIELDS = ["stdout", "stderr", "compile_output", "message", "status", "time", "memory"];

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Use GET." });
  }
  const { token } = req.query;
  if (typeof token !== "string" || !/^[\w-]{10,100}$/.test(token)) return res.status(400).json({ error: "The run token is not valid." });
  try {
    // One try per request. The browser polls, so it decides when to ask again.
    const data = await judge0(`/submissions/${token}?base64_encoded=false&fields=${FIELDS.join(",")}`);
    return res.status(200).json(Object.fromEntries(FIELDS.map((name) => [name, data[name] ?? null])));
  } catch (error) {
    const known = error instanceof RunnerError ? error : new RunnerError(500, "Something went wrong on our side. Please try again.");
    return res.status(known.status).json({ error: known.message });
  }
}
