/**
 * When a card comes back. This is SM-2, the method SuperMemo published in 1987, with four buttons instead of six grades.
 * It is old and simple. Nothing here is tuned to the student.
 */
export type Grade = "again" | "hard" | "good" | "easy";
export interface Schedule {
  /** Successful reviews in a row. */
  reps: number;
  ease: number;
  /** Days until the next review. */
  interval: number;
  /** Local day, YYYY-MM-DD. */
  due: string;
}

const QUALITY = { hard: 3, good: 4, easy: 5 };

/** The day in the student's own time zone. */
export const dayOf = (now: Date) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

export const addDays = (now: Date, days: number) => dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));

export const newSchedule = (now: Date): Schedule => ({ reps: 0, ease: 2.5, interval: 0, due: dayOf(now) });

export function review(card: Schedule, grade: Grade, now: Date): Schedule {
  // A forgotten card starts again. SM-2 leaves its ease alone.
  if (grade === "again") return { reps: 0, ease: card.ease, interval: 1, due: addDays(now, 1) };
  const q = QUALITY[grade];
  const ease = Math.max(1.3, card.ease + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const interval = card.reps === 0 ? 1 : card.reps === 1 ? 6 : Math.round(card.interval * card.ease);
  return { reps: card.reps + 1, ease, interval, due: addDays(now, interval) };
}
