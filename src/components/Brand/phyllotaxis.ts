/** The turn between one seed and the next that packs a sunflower head evenly: 360 x (1 - 1/phi) degrees. */
export const GOLDEN_ANGLE = 137.507764;

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Vogel's model (1979): seed n of `total` sits at n turns of `angle`, at a distance that grows with the root of n. The head has radius 1. */
export function seedAt(n: number, total: number, angle = GOLDEN_ANGLE) {
  const r = Math.sqrt(n / total);
  return { x: r * Math.cos(rad(n * angle)), y: r * Math.sin(rad(n * angle)), r };
}
