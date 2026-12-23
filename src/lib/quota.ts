import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * How often paid services may be used. This is the only place with these numbers.
 * The counts are kept on the server, in one file, so a restart or a cleared browser does not reset them.
 * It works for one server process. With several servers, this file must become a shared store with the same functions.
 */
export const LIMITS = {
  guest: { explain: 5, quiz: 1, code: 0, minute: 2, together: 1 },
  student: { explain: 30, quiz: 5, code: 10, minute: 6, together: 1 },
  /** All guests from one address together, so that clearing cookies does not give a new allowance. */
  address: { explain: 25, quiz: 5, code: 0 },
} as const;
export type Kind = "explain" | "quiz" | "code";
export interface Caller {
  role: "guest" | "student";
  /** Never a name or an email. Stored only as a hash. */
  id: string;
  address: string;
}
/** The most that AI answers may cost in one day for the whole site, in US dollars. */
export const dailyDollars = (value = process.env.PHI_DAILY_BUDGET?.trim() || process.env.PHI_DAILY_USD) => {
  const dollars = Number(value?.trim() || 1);
  return Number.isFinite(dollars) && dollars >= 0 ? dollars : 1;
};

const MINUTE = 60_000;
interface Book {
  day: string;
  dollars: number;
  used: Record<string, number>;
}
export type Refusal = { ok: false; why: "sign-in" | "minute" | "day" | "busy" | "budget"; retryAt: number };
export type Permit = { ok: true; left: number; settle: (result: { dollars: number; counts: boolean }) => void };

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);
export const nextDay = (now: number) => Date.parse(`${dayOf(now)}T00:00:00Z`) + 24 * 60 * MINUTE;

/** Reserving and counting happen in one step without waiting in between, so two requests can never share the last place. */
export function createQuota(file: string | null, budget = dailyDollars()) {
  let secret = "";
  let book: Book = { day: "", dollars: 0, used: {} };
  try {
    const saved = file && JSON.parse(fs.readFileSync(file, "utf8"));
    if (typeof saved?.secret === "string" && saved.book?.used) ({ secret, book } = saved);
  } catch {} // First start.
  // On hosts with many short-lived servers the file is not shared, so a fixed secret keeps a guest's cookie valid on all of them.
  const fixed = process.env.PHI_QUOTA_SECRET?.trim();
  if (fixed && fixed.length >= 32) secret = fixed;
  if (!secret) secret = randomBytes(32).toString("hex");
  const recent = new Map<string, number[]>();
  const running = new Map<string, number>();

  const save = () => {
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.new`, JSON.stringify({ secret, book }), { mode: 0o600 });
      fs.renameSync(`${file}.new`, file);
    } catch (error) {
      console.error("The usage file could not be written. Counts last only until the server stops.", (error as Error).message);
    }
  };
  save();
  const hash = (text: string) => createHmac("sha256", secret).update(text).digest("hex").slice(0, 32);
  const today = (now: number) => {
    if (book.day < dayOf(now)) book = { day: dayOf(now), dollars: 0, used: {} };
    return book;
  };
  const names = (caller: Caller, kind: Kind) => ({ own: `${hash(`${caller.role}:${caller.id}`)}:${kind}`, shared: caller.role === "guest" ? `${hash(`address:${caller.address}`)}:${kind}` : null });

  return {
    left(caller: Caller, kind: Kind, now = Date.now()) {
      const { used } = today(now);
      const { own, shared } = names(caller, kind);
      const mine = LIMITS[caller.role][kind] - (used[own] ?? 0);
      return Math.max(0, shared ? Math.min(mine, LIMITS.address[kind] - (used[shared] ?? 0)) : mine);
    },
    /** `worst` is the most that this request can cost. It is set aside now and corrected by `settle`. */
    reserve(caller: Caller, kind: Kind, worst: number, now = Date.now()): Permit | Refusal {
      const limits = LIMITS[caller.role];
      const refuse = (why: Refusal["why"], retryAt: number): Refusal => ({ ok: false, why, retryAt });
      const current = today(now);
      const { own, shared } = names(caller, kind);
      const who = own.split(":")[0];
      if (limits[kind] === 0) return refuse("sign-in", nextDay(now));
      if (this.left(caller, kind, now) < 1) return refuse("day", nextDay(now));
      if ((running.get(who) ?? 0) >= limits.together) return refuse("busy", now + 3000);
      const last = (recent.get(who) ?? []).filter((at) => now - at < MINUTE);
      if (last.length >= limits.minute) return refuse("minute", last[0] + MINUTE);
      if (worst > 0 && current.dollars + worst > budget) return refuse("budget", nextDay(now));

      if (recent.size > 10_000) recent.forEach((times, key) => now - times[times.length - 1] >= MINUTE && recent.delete(key));
      recent.set(who, [...last, now]);
      running.set(who, (running.get(who) ?? 0) + 1);
      for (const name of [own, shared]) if (name) current.used[name] = (current.used[name] ?? 0) + 1;
      current.dollars += worst;
      save();
      let open = true;
      return {
        ok: true,
        left: this.left(caller, kind, now),
        settle({ dollars, counts }) {
          if (!open) return;
          open = false;
          running.set(who, running.get(who)! - 1);
          if (!running.get(who)) running.delete(who);
          if (book !== current) return; // Midnight passed. The old day is closed.
          current.dollars = Math.max(0, current.dollars - worst + dollars);
          // A failure on our side does not use up the student's allowance.
          if (!counts) for (const name of [own, shared]) if (name) current.used[name]--;
          save();
        },
      };
    },
    /** A guest is a random number in a signed cookie. The page's scripts cannot read it. */
    newGuest() {
      const id = randomBytes(16).toString("hex");
      return { id, cookie: `${id}.${hash(`guest:${id}`)}` };
    },
    readGuest(cookie: string | undefined) {
      const [id, mark] = (cookie ?? "").split(".");
      if (!/^[0-9a-f]{32}$/.test(id) || !/^[0-9a-f]{32}$/.test(mark ?? "")) return null;
      return timingSafeEqual(Buffer.from(mark), Buffer.from(hash(`guest:${id}`))) ? id : null;
    },
    spent: (now = Date.now()) => today(now).dollars,
  };
}

// Next.js builds each API route on its own. One shared copy keeps one count.
const shared = globalThis as { phycodeQuota?: ReturnType<typeof createQuota> };
export const quota = () => (shared.phycodeQuota ??= createQuota(process.env.PHI_USAGE_FILE || path.join(process.cwd(), ".data", "usage.json")));
