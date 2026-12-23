/**
 * Today's mystery: one surprising question a day, the same for everyone. Guess, then watch it happen.
 * Every answer is computed here from the physics, and the scenes are drawn from these same numbers.
 */
export type Scene = "drop" | "float" | "throw" | "brake" | "jump" | "pull" | "orbit";
export interface Mystery {
  id: string;
  scene: Scene;
  question: string;
  options: string[];
  right: number;
  /** Two short sentences at most. */
  why: string;
  /** The numbers behind the answer, for "show me the maths". */
  maths: string[];
  /** An existing page that goes deeper. */
  deeper?: { href: string; label: string };
  /** What the model leaves out. */
  assume: string;
}

const G = 9.81;
const MOON = 1.62;
const round = (x: number, p = 1) => Math.round(x * 10 ** p) / 10 ** p;
const range = (v: number, deg: number) => (v * v * Math.sin((2 * deg * Math.PI) / 180)) / G;

export const MYSTERIES: Mystery[] = [
  {
    id: "drop",
    scene: "drop",
    question: "A bowling ball and a tennis ball are dropped together from 20 m, with no air. Which lands first?",
    options: ["The bowling ball", "The tennis ball", "They land together"],
    right: 2,
    why: "Gravity pulls harder on the heavy ball, but it is also harder to speed up. The two cancel, so every object falls with the same acceleration.",
    maths: [`a = F / m = (m g) / m = g = ${G} m/s²`, `t = √(2h / g) = √(2 × 20 / ${G}) = ${round(Math.sqrt(40 / G), 2)} s for both`],
    deeper: { href: "/experiment/claims/heavy-falls", label: "Test the claim yourself" },
    assume: "No air. With air, a light ball of the same size falls a little slower.",
  },
  {
    id: "float",
    scene: "float",
    question: "A steel ship weighs 50,000 tonnes. A steel nail weighs 5 grams. Which one floats?",
    options: ["The nail", "The ship", "Neither"],
    right: 1,
    why: "What matters is the average density of the whole thing. The ship's hull holds mostly air, so on average it is lighter than water. The solid nail is not.",
    maths: ["Steel: 7,850 kg/m³. Sea water: 1,025 kg/m³.", "Nail: 7,850 > 1,025, so it sinks.", "Ship: its mass ÷ the volume of hull and air inside ≈ 600 kg/m³ < 1,025, so it floats."],
    deeper: { href: "/experiment/claims/heavy-sinks", label: "Test the claim yourself" },
    assume: "The ship's average density is a typical value for a loaded cargo ship, rounded.",
  },
  {
    id: "throw",
    scene: "throw",
    question: "You throw a ball at 20 m/s, once at 30° and once at 60°. Which throw lands further away?",
    options: ["30°", "60°", "Same distance"],
    right: 2,
    why: "The range depends on sin 2θ, and sin 60° equals sin 120°. The low throw is fast along the ground but short in the air; the high throw is the opposite.",
    maths: [`R = v² sin 2θ / g`, `30°: ${round(range(20, 30))} m.  60°: ${round(range(20, 60))} m.`],
    deeper: { href: "/experiment/projectile", label: "Play with the angle" },
    assume: "No air, and the ball lands at the height it was thrown from.",
  },
  {
    id: "brake",
    scene: "brake",
    question: "A car brakes from 30 km/h and stops in 5 m. With the same brakes from 60 km/h, how far does it need?",
    options: ["10 m", "20 m", "15 m"],
    right: 1,
    why: "The brakes must remove all the kinetic energy, ½mv². Twice the speed is four times the energy, so four times the distance.",
    maths: ["d = v² / (2a), so d grows with v².", "(60 / 30)² = 4, and 4 × 5 m = 20 m."],
    deeper: { href: "/experiment/claims/double-speed", label: "Test the claim yourself" },
    assume: "The same steady braking force at every speed, and no reaction time.",
  },
  {
    id: "jump",
    scene: "jump",
    question: "You can jump 0.5 m high on Earth. Jumping the same way on the Moon, how high do you go?",
    options: ["About 1 m", "About 3 m", "About 6 m"],
    right: 1,
    why: `The Moon's gravity is about one sixth of Earth's, so the same take-off speed carries you about six times higher.`,
    maths: [`h = v² / 2g, so h × g stays the same.`, `0.5 m × ${G} / ${MOON} = ${round((0.5 * G) / MOON, 1)} m`],
    deeper: { href: "/experiment/your-problem", label: "Throw something on the Moon" },
    assume: "The same take-off speed. A spacesuit would make it lower.",
  },
  {
    id: "pull",
    scene: "pull",
    question: "A satellite moves from 2 to 4 Earth radii from Earth's centre. What happens to the pull of gravity on it?",
    options: ["Half as strong", "A quarter as strong", "The same"],
    right: 1,
    why: "Gravity spreads out over a sphere whose area grows with the distance squared. Twice as far, a quarter of the pull.",
    maths: ["F = G M m / r²", "(2 / 4)² = 1 / 4"],
    deeper: { href: "/experiment/claims/inverse-square", label: "Test the claim yourself" },
    assume: "Earth treated as a sphere, so its pull acts as if from its centre.",
  },
  {
    id: "orbit",
    scene: "orbit",
    question: "Two satellites circle Earth at the same height. One is ten times heavier. Which one must go faster?",
    options: ["The heavy one", "The light one", "Same speed"],
    right: 2,
    why: "The satellite's mass cancels out, just like a falling ball's. The orbit speed depends only on Earth and the height.",
    maths: ["G M m / r² = m v² / r", "v = √(G M / r), with no m in it."],
    deeper: { href: "/experiment/claims/satellite-mass", label: "Test the claim yourself" },
    assume: "Circular orbits, no air, and satellites far lighter than Earth.",
  },
];

/** The day number since 1 Jan 2026 in the player's own time zone. */
export const dayNumber = (now = new Date()) => Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 86_400_000) + 1;
export const mysteryForDay = (day: number) => MYSTERIES[(((day - 1) % MYSTERIES.length) + MYSTERIES.length) % MYSTERIES.length];
export const dateOfDay = (day: number) => new Date(Date.UTC(2026, 0, day, 12));
/** A day from a link, only if it is a whole number no later than today. Anything else gives today. */
export function readDay(value: unknown, today = dayNumber()): number {
  const n = typeof value === "string" && /^\d{1,5}$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= today ? n : today;
}
/** The words to share: how it went, never the answer. */
export const shareText = (day: number, right: boolean) => `PhyCode mystery #${day}\n${right ? "🌻 I guessed it right." : "🌱 It fooled me."}\nCan you?`;

export const throwRange = range;
export const MOON_G = MOON;
export const EARTH_G = G;
