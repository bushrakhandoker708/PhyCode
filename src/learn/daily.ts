import { FIRST_CASE, caseOf, cleanProgress, solved } from "@/learn/daily-cases";
import { dayNumber, mysteryForDay } from "@/learn/mysteries";

/** Today's mystery for the home page: everyone gets the same one on the same day. Missing a day costs nothing. */
export function mysteryOf(now = new Date()) {
  const day = dayNumber(now);
  return { id: String(day), question: day >= FIRST_CASE ? caseOf(day).family.question : mysteryForDay(day).question, href: "/mystery" };
}

/** Whether this browser already finished today's mystery. */
export function guessedToday(id: string): boolean {
  try {
    if (Number(id) >= FIRST_CASE) return solved(cleanProgress(JSON.parse(localStorage.getItem("phycode-daily-v1") ?? "{}")[id]));
    return Boolean(JSON.parse(localStorage.getItem("phycode-mystery-v1") ?? "{}")[id]);
  } catch {
    return false;
  }
}
