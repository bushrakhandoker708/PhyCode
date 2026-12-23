/**
 * The independent transfer task: the same search as Escape from Earth, in a new physical setting.
 * A fully immersed object stays up (floats or hangs still) when the buoyant force ρ_fluid·g·V is at least its weight ρ_object·g·V,
 * that is when ρ_fluid ≥ ρ_object. Simplified: no surface tension, a rigid object, fluids that do not mix, still water.
 */
export const FN = "minimum_density";

export const STARTER = `def ${FN}(densities):
    # densities: fluid densities in kg/m³, sorted from small to large.
    # floats(rho) runs the force check for one fluid: True if the object stays up in it.
    # Return the smallest density in the list where it stays up, or None if there is none.

    return None
`;

export interface FluidCase {
  args: [number[]];
  object: number;
  name: string;
}
const large = Array.from({ length: 10000 }, (_, i) => Math.round((500 + i * 0.1) * 10) / 10);
export const CASES: FluidCase[] = [
  { name: "equal densities count as staying up", args: [[800, 900, 1000, 1025, 1260]], object: 1000 },
  { name: "repeated values", args: [[700, 1000, 1000, 1000, 1200]], object: 950 },
  { name: "every fluid works", args: [[1100, 1200, 1300]], object: 1000 },
  { name: "no fluid works", args: [[600, 700, 800]], object: 1000 },
  { name: "only the last fluid works", args: [[500, 600, 700, 800, 1300]], object: 1250 },
  { name: "10,000 fluids", args: [large], object: 873.25 },
];

/** The reference answer: the first density in the sorted list with ρ ≥ ρ_object, or null. */
export const answerOf = (c: FluidCase) => c.args[0].find((rho) => rho >= c.object) ?? null;
export const budgetOf = (c: FluidCase) => Math.ceil(Math.log2(c.args[0].length + 1)) + 1;

export interface FluidRun {
  results?: { args: unknown[]; result?: number | null; calls?: { v: number; ok: boolean }[]; error?: string; line?: number }[];
  error?: string;
  line?: number;
}
export interface FluidRow {
  name: string;
  result: number | null | undefined;
  answer: number | null;
  calls: number;
  budget: number;
  ok: boolean;
  error?: string;
}
/** Right answers and efficiency are judged apart: a correct scan is correct, only slower. */
export function judgeFluid(run: FluidRun): { correct: boolean; efficient: boolean; rows: FluidRow[]; message: string } {
  if (!run.results) return { correct: false, efficient: false, rows: [], message: `Python stopped: ${(run.error ?? "").replace(/^Error: /, "")}${run.line ? ` (line ${run.line})` : ""}` };
  const rows = run.results.map((r, i) => {
    const c = CASES[i];
    const answer = answerOf(c);
    return { name: c.name, result: r.result, answer, calls: r.calls?.length ?? 0, budget: budgetOf(c), ok: !r.error && r.result === answer, error: r.error };
  });
  const correct = rows.length === CASES.length && rows.every((r) => r.ok);
  const efficient = correct && rows.every((r) => r.calls <= r.budget);
  const firstWrong = rows.find((r) => !r.ok);
  const message = correct
    ? efficient
      ? "Every case is right, and each search used about as few tests as halving allows."
      : `Every case is right, but some searches used more tests than halving needs (for 10,000 fluids: ${rows[5]?.calls} tests, halving needs about ${rows[5]?.budget}). A correct scan is still correct.`
    : firstWrong?.error
      ? `Python stopped in the case "${firstWrong.name}": ${firstWrong.error.replace(/^Error: /, "")}`
      : `Not yet right. In the case "${firstWrong?.name}" your function returned ${firstWrong?.result ?? "None"}.`;
  return { correct, efficient, rows, message };
}
