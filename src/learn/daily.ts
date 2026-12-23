/**
 * One short mystery a day, taken from claims PhyCode already checks with experiments.
 * Everyone gets the same one on the same day. Missing a day costs nothing.
 */
export const MYSTERIES = [
  { id: "golden-angle", question: "Is the sunflower's angle exactly 137.5°?" },
  { id: "heavy-sinks", question: "Can a steel ship float while a nail sinks?" },
  { id: "heavy-falls", question: "Do heavy things really fall faster?" },
  { id: "best-angle", question: "Is 45° always the best angle to throw?" },
  { id: "satellite-mass", question: "Does a heavier satellite need more speed?" },
  { id: "double-speed", question: "Twice the speed, twice the energy?" },
  { id: "inverse-square", question: "Double the distance, half the pull?" },
  { id: "circle-proof", question: "Does a perfect orbit prove the law?" },
  { id: "rough-data", question: "Which law fits rough data?" },
] as const;

/** Days since 1 Jan 2026 in the student's own time zone pick the mystery. */
export function mysteryOf(now = new Date()) {
  const day = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 86_400_000);
  const m = MYSTERIES[((day % MYSTERIES.length) + MYSTERIES.length) % MYSTERIES.length];
  return { ...m, href: `/experiment/claims/${m.id}` };
}
