/** The numbers behind the beginner explainers, apart from the drawings so that they can be tested. */

/** Reaction time and braking used in the pictures: a normal driver on a dry road. */
export const REACTION = 1;
export const BRAKING = 8;
export const metresPerSecond = (kmh: number) => kmh / 3.6;
export const beforeBrakes = (kmh: number, reaction = REACTION) => metresPerSecond(kmh) * reaction;
export const whileBraking = (kmh: number) => metresPerSecond(kmh) ** 2 / (2 * BRAKING);

/** Where the car is, s seconds after the barrier is seen. */
export const carAfter = (kmh: number, s: number, reaction = REACTION) => {
  const v = metresPerSecond(kmh);
  const b = Math.min(Math.max(0, s - reaction), v / BRAKING);
  return v * Math.min(s, reaction) + v * b - (BRAKING * b * b) / 2;
};
export const stopTime = (kmh: number, reaction = REACTION) => reaction + metresPerSecond(kmh) / BRAKING;

/** Boxes from left to right: first those that fall back, then those that escape. What is known after opening some of them. */
export function stillPossible(count: number, first: number, opened: number[]): [number, number] {
  let low = 0;
  let high = count - 1;
  for (const i of opened) {
    if (i >= first) high = Math.min(high, i);
    else low = Math.max(low, i + 1);
  }
  return [low, high];
}
export const middle = (low: number, high: number) => Math.floor((low + high) / 2);
/** The most boxes that must be opened when the middle one is opened each time. The last box always escapes. */
export const mostOpened = (count: number) => Math.ceil(Math.log2(count));
