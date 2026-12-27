/**
 * The circuit on the bench: a battery of 1.5 V cells and lamps of 10 ohms each. V = I R, and everything on the page comes from here.
 * Simplified: the battery, the wires and the meter have no resistance, and the wire in a lamp keeps its 10 ohms when it is hot.
 */
export type Part = number | { row: Part[] } | { side: Part[] };
export type Way = "one" | "row" | "side";
export const CELL = 1.5;
export const LAMP = 10;
export const CIRCUIT: Record<Way, Part> = { one: LAMP, row: { row: [LAMP, LAMP] }, side: { side: [LAMP, LAMP] } };

/** In a row the resistances add up. Side by side their reciprocals do. */
export function total(part: Part): number {
  if (typeof part === "number") return part;
  if ("row" in part) return part.row.reduce<number>((sum, p) => sum + total(p), 0);
  return 1 / part.side.reduce<number>((sum, p) => sum + 1 / total(p), 0);
}
export function measure(way: Way, cells: number) {
  const volts = cells * CELL;
  const ohms = total(CIRCUIT[way]);
  const amps = volts / ohms;
  /** The current in each lamp. */
  const each = way === "side" ? amps / 2 : amps;
  return { volts, ohms, amps, each, lampVolts: each * LAMP, lampWatts: each * each * LAMP };
}
