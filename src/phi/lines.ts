/**
 * What Phi says beside an experiment, in its own words. Every function gets facts of the page: what the solver calculated, what the checker found,
 * what is saved. Without the fact there is no line. A line never changes a result, and no sentence that somebody typed can bring one out.
 */
export const LINES = {
  meet: "I'm Phi. I have a habit of asking why.",
  before: "Make a prediction. I'll run the experiment.",
  unexpected: "Wait. Did you see that?",
  wrong: "Hmm. Your code runs. But the universe disagrees.",
  found: "You found it! Now let's see if it always works.",
  open: "I haven't checked that one yet. I'd rather leave it open.",
  back: "Remember those missing fourteen metres? I've got another mystery for you.",
  rules: "The universe has rules. Let's see if your code follows them.",
} as const;

/** After the checker ran a program. `result`: the program came to its end and gave a number. `shown`: the page had shown the whole solution. */
export function codeLine(f: { right: boolean; result: boolean; shown: boolean }): string | null {
  if (f.right) return f.shown ? null : LINES.found;
  return f.result ? LINES.wrong : null;
}
/** On the braking road: before the first drive, and when that drive went another way than the visitor said. */
export function brakeLine(f: { step: "open" | "clock" | "delay" | "flag"; playing: boolean; over: boolean; surprised: boolean | null }): string | null {
  if (f.playing) return null;
  if (f.step === "open") return LINES.before;
  return f.step === "clock" && f.over && f.surprised ? LINES.unexpected : null;
}
/**
 * After a launch that fell back, when the learner has crossed out what it rules out. The number is what was really crossed out.
 * A launch that rules out only a little is not praised.
 */
export function launchLine(f: { ok: boolean; before: number; after: number }): string | null {
  const gone = f.before - f.after;
  return !f.ok && gone > 1 && gone >= f.before * 0.4 ? `That rocket failed. Brilliant. We've just eliminated ${gone.toLocaleString("en")} possibilities.` : null;
}
/** For somebody who comes back: only when the braking case is really finished on this device, and another one is not. */
export function backLine(done: Record<string, { finished?: number } | undefined>, others: string[]): { line: string; next: string } | null {
  const next = others.find((id) => !done[id]?.finished);
  return done["stop-the-car"]?.finished && next ? { line: LINES.back, next } : null;
}
/** The lines that have a sound file. The numbers are those of a learner who always launches in the middle of the 1,024 speeds. */
export const SPOKEN = [...Object.values(LINES), ...[512, 256, 128, 64, 32, 16, 8, 4, 2].map((n) => `That rocket failed. Brilliant. We've just eliminated ${n} possibilities.`)];
