/** The golden angle in degrees, 360 / phi squared, at full precision. The rounded 137.5 is a different angle: exactly 55/144 of a turn. */
export const GOLDEN_ANGLE = 180 * (3 - Math.sqrt(5));

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** Vogel's model (1979): seed n of `total` sits at n turns of `angle`, at a distance that grows with the root of n. The head has radius 1. */
export function seedAt(n: number, total: number, angle = GOLDEN_ANGLE) {
  const r = Math.sqrt(n / total);
  return { x: r * Math.cos(rad(n * angle)), y: r * Math.sin(rad(n * angle)), r };
}
