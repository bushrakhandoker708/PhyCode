/**
 * How a car behaves after it touches a wall. ONLY AN ILLUSTRATION: the coding problem ends at the touch, and no number of a run,
 * and nothing that is checked, depends on this. The shape follows real tests, so that it looks like a real hit:
 *
 * - Front of the car shorter by 579 mm (2012 Toyota Camry, at rest after the test, 56 km/h into a flat wall, NHTSA report
 *   NCAP-MGA-2012-030), 603 mm (2005 Corolla), 622 mm (2019 Lexus ES), 438 to 447 mm (2022 Subaru WRX, 2025 Nissan Murano).
 * - The car leaves the wall again after 65 to 115 ms (Tesla Model Y 65, Camry 88, Honda CR-V 92, Hyundai Sonata 115).
 * - The whole change of speed is 67 to 70 km/h for a hit at 56 km/h, so it comes back at up to a fifth of its speed.
 *   Drawn much calmer here, at a twentieth: it comes to rest a few centimetres from the wall, so that every later picture still shows
 *   what it hit. A real car would roll back further.
 * - From the 1,000 pictures a second of the Camry test: the bonnet begins to buckle after about 28 ms and stands as one roof-shaped
 *   fold after about 45 ms, with its hinge at the windscreen; the front wheel stays upright in its arch and stops turning after about
 *   50 ms; the rear wheels leave the ground, highest near 150 ms, and are down again before 280 ms; the cabin keeps its shape.
 *
 * Reports: https://nrd-static.nhtsa.dot.gov/reports/vehdb/ . No picture, film or sound of a test is used in this project.
 */
export const RETURN = 0.05;
/** The most that is ever drawn, in metres. Faster hits look the same. */
export const DEEPEST = 0.56;
const FALL = 7.5;

export interface Wreck {
  /** How far the front is pushed in now, in metres. */
  fold: number;
  /** How far the uncrushed part of the car has gone past the place of the touch. Negative: it rolled back. */
  on: number;
  /** How much the front wheels still turn, from 1 to 0. */
  roll: number;
  bags: number;
}
/** Deepest crush in metres, and the seconds until then, for a hit at v m/s. */
export const crushOf = (v: number) => {
  const deep = Math.min(DEEPEST, 0.0325 * v);
  // A push that grows and then ends: the way is a quarter of a sine wave.
  return { deep, stop: v > 0 ? (deep * Math.PI) / (2 * v) : 0 };
};
export function wreck(v: number, s: number): Wreck {
  const { deep, stop } = crushOf(v);
  if (s <= 0 || v <= 0) return { fold: 0, on: 0, roll: 1, bags: 0 };
  // The metal springs back a little, and that pushes the car away from the wall.
  const spring = deep * 0.04;
  const back = v * RETURN;
  const loose = (2 * spring) / back;
  let fold: number;
  let on: number;
  if (s < stop) fold = on = deep * Math.sin((Math.PI / 2) * (s / stop));
  else {
    const w = s - stop;
    const k = Math.min(1, w / loose);
    fold = deep - spring * k * k;
    // It speeds up while the metal pushes, and then rolls until the locked wheels stop it.
    const free = Math.min(Math.max(0, w - loose), back / FALL);
    on = fold - back * free + (FALL * free * free) / 2;
  }
  return {
    fold,
    on,
    roll: Math.max(0, 1 - s / 0.05),
    bags: v > 7 ? Math.min(1, Math.max(0, (s - 0.018) / 0.03)) * (1 - 0.25 * Math.min(1, Math.max(0, (s - 0.12) / 0.5))) : 0,
  };
}

/** The body on its springs: how fast it swings, and how soon that dies away. */
const SWING = 9.5;
const DAMP = 0.36;
/** How far the body leans when a steady push begins, from 0 to 1. It goes a little too far and comes back. */
export function lean(s: number) {
  if (s <= 0) return 0;
  const w = SWING * Math.sqrt(1 - DAMP * DAMP);
  return 1 - Math.exp(-DAMP * SWING * s) * (Math.cos(w * s) + ((DAMP * SWING) / w) * Math.sin(w * s));
}
/** Nose down in radians, s seconds after a hit at v m/s. `before` and `turning` are the lean and its speed at the touch. */
export function dive(v: number, s: number, before = 0, turning = 0) {
  const { deep, stop } = crushOf(v);
  let [p, q] = [before, turning];
  const h = 0.001;
  // The push of the wall ends when the front is folded. After that the springs bring the body back to level.
  for (let t = 0; t < Math.min(s, 3) - 1e-9; t += h) {
    const push = t < stop ? deep * (Math.PI / 2 / stop) ** 2 * Math.sin(((Math.PI / 2) * t) / stop) : 0;
    const part = Math.min(h, s - t);
    q += (0.03 * push - 2 * DAMP * SWING * q - SWING * SWING * p) * part;
    p += q * part;
  }
  return p;
}
