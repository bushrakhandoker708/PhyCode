import type { NextApiRequest, NextApiResponse } from "next";
import { clientOf, createLimiter } from "@/lib/rateLimit";

const allowed = createLimiter(30);
const clean = (value: unknown, max: number) => (typeof value === "string" ? value.replace(/[\r\n]+/g, " ").slice(0, max) : "");

/** Writes a short browser error report to the server log. Nothing is kept in memory. */
export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false });
  }
  if (!allowed(clientOf(req))) return res.status(429).json({ success: false });
  const { message, context } = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  if (!clean(message, 1)) return res.status(400).json({ success: false });
  console.error(`Browser error [${clean(context, 60)}]: ${clean(message, 300)}`);
  return res.status(200).json({ success: true });
}
