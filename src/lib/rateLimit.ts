import type { NextApiRequest } from "next";

// Counts live in memory, per server process. Enough to stop floods on one server.
// With several servers or serverless hosting, use a shared store or the host's own limits as well.

const MINUTE = 60_000;
const DAY = 86_400_000;
const MAX_CLIENTS = 10_000;

/** Allows `limit` uses per name in each window. */
export function createLimiter(limit: number, window = MINUTE) {
  const seen = new Map<string, { count: number; since: number }>();
  return (name: string, now = Date.now()): boolean => {
    let entry = seen.get(name);
    if (!entry || now - entry.since >= window) {
      if (!entry && seen.size >= MAX_CLIENTS) {
        seen.forEach((old, key) => now - old.since >= window && seen.delete(key));
        if (seen.size >= MAX_CLIENTS) return false;
      }
      entry = { count: 0, since: now };
      seen.set(name, entry);
    }
    if (entry.count >= limit) return false;
    entry.count++;
    return true;
  };
}

/**
 * The address to count against. A caller can write anything in X-Forwarded-For, so it is ignored
 * unless TRUST_PROXY=1 says that our own proxy adds the last entry.
 */
export function clientOf(req: Pick<NextApiRequest, "headers" | "socket">, trustProxy = process.env.TRUST_PROXY === "1"): string {
  const forwarded = trustProxy ? String(req.headers["x-forwarded-for"] ?? "").split(",").pop()?.trim() : "";
  return forwarded || req.socket.remoteAddress || "unknown";
}

export function dailyLimit(value = process.env.JUDGE0_DAILY_CALLS): number {
  const limit = Number(value?.trim() || 1000);
  return Number.isInteger(limit) && limit >= 0 ? limit : 1000;
}

/** Every call to Judge0 counts against the plan, so starts and result checks share one daily total. */
const today = createLimiter(dailyLimit(), DAY);
export const withinDailyLimit = () => today("all");
