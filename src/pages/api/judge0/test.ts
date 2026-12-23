import type { NextApiRequest, NextApiResponse } from "next";
import { judge0Configured } from "@/lib/judge0Server";

/** Says whether a key is set. It does not call Judge0, because every call counts against the plan. */
export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.status(judge0Configured ? 200 : 503).json({ success: judge0Configured, message: judge0Configured ? "A key is set. It has not been tried." : "RAPIDAPI_KEY is not set." });
}
