import { valueOf, type Equation } from "./equations.ts";
import type { Env } from "./expr.ts";

/** What each symbol means in the world, in one or two short sentences. First by equation, then for every equation. */
const MEANS: Record<string, string> = {
  "gravity.g": "How strongly the planet pulls here, compared with the pull at one radius. In the drawing it is the arrow.",
  "attraction.F": "The pull on each of the two bodies. Both feel the same force, in opposite directions.",
  "attraction.r": "From centre to centre, not from surface to surface.",
  "attraction.m1": "How much matter the first body has. Its size in the drawing grows with it.",
  "attraction.m2": "How much matter the second body has.",
  "orbital-speed.v": "How fast the satellite must go sideways to stay on this circle.",
  "orbital-speed.M": "How much matter the planet has. The satellite's own mass is not in the equation at all.",
  "velocity.v": "How fast it moves at the end, and which way. Negative means backwards.",
  "displacement.s": "How far it is from the start at the end, not how much road it covered.",
  "second-law.F": "All the pushes and pulls added together, with their directions.",
  "second-law.a": "How many metres per second it gains in every second.",
  "kinetic-energy.E": "The energy it has because it moves. Stopping it means taking all of this away.",
  "kinetic-energy.v": "How fast it moves. It is squared: the speed is multiplied by itself, so it counts twice.",
  "momentum.p": "How hard the motion is to stop, with its direction.",
  "momentum.v": "How fast and which way. A minus sign means to the left.",
  "projectile.R": "How far from you the ball lands.",
  "projectile.v": "How fast the ball leaves. It is squared: a faster ball flies faster and also longer.",
  "projectile.angle": "How steep the throw is. 0° is along the ground, 90° is straight up.",
  "projectile.g": "How strongly the ground pulls the ball back. It bends the path.",
  "pressure.P": "How hard the fluid presses on every square metre, because of the fluid above it.",
  "pressure.g": "Gravity gives the fluid its weight. Without it there is no pressure from depth.",
  "buoyancy.B": "How hard the fluid pushes up on the block.",
  "buoyancy.V": "Only the part under the surface counts. That much fluid had to move aside.",
  "buoyancy.g": "Gravity gives the fluid that moved aside its weight.",
  m: "How much matter there is. More mass is harder to speed up and harder to stop.",
  r: "Distance from the centre of the planet, not from its surface.",
  u: "How fast it moves when the clock starts.",
  a: "How much the velocity changes in every second. Negative means it slows down.",
  t: "How long you watch.",
  rho: "How many kilograms one cubic metre of the fluid has.",
  h: "How far under the surface you are.",
  G: "The same number everywhere in the universe, 6.674 × 10⁻¹¹. It sets how strong gravity is.",
  pi: "The circle number, 3.14159…",
};
export const meaning = (equation: Equation, id: string) => MEANS[`${equation.id}.${id}`] ?? MEANS[id] ?? "";

/** What doubling this one number does to the result, worked out with the equation itself. Null when there is no such simple rule here. */
export function doubling(equation: Equation, id: string, values: Env): string | null {
  const v = equation.vars.find((x) => x.id === id);
  const now = valueOf(equation, values);
  if (!v || !now || !values[id] || v.unit === "°") return null;
  const ratio = (at: Env) => valueOf(equation, { ...at, [id]: at[id] * 2 }) / valueOf(equation, at);
  const here = ratio(values);
  // Only a rule if it is the same from another starting point.
  if (!Number.isFinite(here) || Math.abs(ratio({ ...values, [id]: values[id] * 1.5 }) - here) > 1e-9) return null;
  const words = [[1, "nothing changes"], [2, "doubles too"], [4, "becomes 4 times as large"], [0.5, "halves"], [0.25, "falls to a quarter"], [Math.SQRT2, "becomes 1.41 times as large"], [Math.SQRT1_2, "falls to 0.71 of it"]].find(([x]) => Math.abs((x as number) - here) < 1e-9);
  return words ? `Double ${v.symbol} and ${equation.left} ${words[1]}.` : null;
}
