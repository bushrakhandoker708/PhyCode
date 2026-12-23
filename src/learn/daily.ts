import { dayNumber, mysteryForDay } from "@/learn/mysteries";

/** Today's mystery for the home page: everyone gets the same one on the same day. Missing a day costs nothing. */
export function mysteryOf(now = new Date()) {
  const day = dayNumber(now);
  const m = mysteryForDay(day);
  return { id: String(day), question: m.question, href: "/mystery" };
}

/** Whether this browser already guessed today's mystery. */
export function guessedToday(id: string): boolean {
  try {
    return Boolean(JSON.parse(localStorage.getItem("phycode-mystery-v1") ?? "{}")[id]);
  } catch {
    return false;
  }
}
