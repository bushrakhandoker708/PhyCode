import { equationById, valueOf, type ConceptId, type Variable } from "./equations.ts";
import { show } from "./expr.ts";

/**
 * Prepared claims, of the kind an AI might give. Some hold and some do not, so doubting everything is not a winning plan.
 * The "measurement" is calculated from the accepted law. It is not data from a real instrument, and the page says so.
 */
export interface Trial {
  claimed: string;
  measured: string;
  /** Null: this test cannot tell. */
  agrees: boolean | null;
}
export interface Claim {
  id: string;
  title: string;
  claim: string;
  /** Why it sounds right. */
  sounds: string;
  concept: ConceptId;
  inputs: Variable[];
  run: (values: Record<string, number>) => Trial;
  /** Does it hold everywhere that the sliders reach? Null: the evidence on offer cannot decide it, and saying so is the right answer. */
  holds: boolean | null;
  verdictWhy: string;
  /** "What does it depend on?" or "Why does it hold?" */
  ask: string;
  reasons: string[];
  reason: number;
  /** A model to repair in Python, when the claim is an equation. */
  repair?: { equation: string; code: string };
  question: string;
  keywords: string;
  /** The checked answer to the question behind the claim. Phi says this first, so a claim is never offered in place of a fact. */
  answer: string;
  /** How to correct the claim, for "how do I fix it?" right after it. */
  fix: string;
}

const v = (id: string, symbol: string, name: string, unit: string, min: number, max: number, step: number, start: number): Variable => ({ id, symbol, name, unit, min, max, step, start });
const g = 9.8;

/** Exact range with no air, from a height h to the ground. */
export const rangeFrom = (speed: number, degrees: number, h: number) => {
  const a = (degrees * Math.PI) / 180;
  const up = speed * Math.sin(a);
  return (speed * Math.cos(a) * (up + Math.sqrt(up * up + 2 * g * h))) / g;
};

/** Time for a ball to fall h metres. With air it is the exact solution for drag that grows with the square of the speed. */
export const fallTime = (mass: number, h: number, air: boolean) => {
  if (!air) return Math.sqrt((2 * h) / g);
  // A ball of 11 cm radius in air at sea level: drag = ½ · 1.2 · 0.47 · πr² · v².
  const limit = Math.sqrt((mass * g) / (0.5 * 1.2 * 0.47 * Math.PI * 0.11 ** 2));
  return (limit / g) * Math.acosh(Math.exp((g * h) / limit ** 2));
};

export const CLAIMS: Claim[] = [
  {
    id: "inverse-square", answer: "The pull of gravity falls with the square of the distance: F = GMm / r². Twice as far gives a quarter of the pull. (Potential energy goes as −1 / r. That is a different quantity, not the pull.)", fix: "Use the square: the pull at distance r is GMm / r², not GMm / r. Check it at r = 2: the right law gives a quarter, which is what the experiment measures.", title: "The pull of gravity", concept: "gravitation", keywords: "gravity distance ai claim verify orbit inverse square",
    claim: "Gravity gets weaker as you move away, so the pull at distance r is 1 / r.",
    sounds: "It gets weaker with distance, and at r = 1 it gives exactly the right number.",
    inputs: [v("r", "r", "Distance from the centre", "radii", 1, 4, 0.25, 1)],
    run: ({ r }) => {
      const law = valueOf(equationById("gravity")!, { r });
      return { claimed: show(1 / r), measured: show(law), agrees: Math.abs(1 / r - law) < 1e-9 };
    },
    holds: false, verdictWhy: "The claim is right only at r = 1. At r = 2 it says a half, and the measured pull is a quarter.",
    ask: "What is wrong with the claim?", reasons: ["Gravity does not get weaker with distance", "It falls with the square of the distance, not with the distance", "It is too weak by the same factor everywhere"], reason: 1,
    repair: { equation: "gravity", code: "def gravity(r):\n    return 1 / r" }, question: "power-1",
  },
  {
    id: "best-angle", answer: "On flat ground with no air, 45° throws farthest. From a height, or with air, a lower angle goes farther.", fix: "Say “on flat ground with no air”. From a height of 10 m the best angle is about 39°.", title: "The best angle", concept: "projectiles", keywords: "projectile 45 degrees best angle hill cliff throw ai claim",
    claim: "To throw a ball as far as possible, always throw it at 45°.",
    sounds: "It is in many textbooks, and on flat ground it is true.",
    inputs: [v("angle", "θ", "Your angle", "°", 20, 60, 1, 45), v("h", "h", "Height you throw from", "m", 0, 20, 1, 0)],
    run: ({ angle, h }) => {
      const best = rangeFrom(20, 45, h);
      const mine = rangeFrom(20, angle, h);
      return { claimed: `45° goes farthest: ${best.toFixed(2)} m`, measured: `${angle}° goes ${mine.toFixed(2)} m`, agrees: mine <= best + 1e-9 };
    },
    holds: false, verdictWhy: "On flat ground no angle beats 45°. From a height of 10 m, a throw at 39° goes farther than one at 45°.",
    ask: "What does it depend on?", reasons: ["The mass of the ball", "The height you throw from", "The colour of the sky at launch"], reason: 1, question: "throw-2",
  },
  {
    id: "heavy-sinks", answer: "Floating depends on density, not on weight: an object floats when it is less dense than the water.", fix: "Compare densities, not masses: a 600 kg log of 1 m³ is less dense than water, so it floats.", title: "Heavy things sink", concept: "buoyancy", keywords: "float sink heavy buoyancy ship why do objects float ai claim",
    claim: "A 1 kg steel ball sinks. So anything heavier than 1 kg sinks too.",
    sounds: "Stones sink, feathers float, and heavy things press down harder.",
    inputs: [v("m", "m", "Mass of the object", "kg", 2, 1000, 1, 600), v("V", "V", "Volume of the object", "m³", 0.1, 1, 0.05, 0.1)],
    run: ({ m, V }) => {
      const density = m / V;
      return { claimed: "It sinks", measured: density < 1000 ? `It floats, ${Math.round((density / 1000) * 100)}% under water` : density === 1000 ? "It stays where you put it" : "It sinks", agrees: density > 1000 };
    },
    holds: false, verdictWhy: "A 600 kg log with a volume of 1 m³ floats, although it is 600 times heavier than the ball.",
    ask: "What does it depend on?", reasons: ["The mass alone", "The mass compared with the volume: the density", "How deep the water is"], reason: 1, question: "float-2",
  },
  {
    id: "heavy-falls", answer: "Without air, every object falls with the same acceleration, whatever its mass. Air resistance is what can make a light object slower.", fix: "Add the condition: with air, the heavy ball can land first; without air, both land together.", title: "Heavy things fall faster", concept: "newton", keywords: "fall faster heavier galileo air resistance drag mass ai claim",
    claim: "Heavier objects always fall faster. A 5 kg ball lands before a light ball of the same size.",
    sounds: "You have seen a hammer and a feather fall.",
    inputs: [v("m", "m", "Mass of the light ball", "kg", 0.05, 4.95, 0.05, 1), v("h", "h", "Height", "m", 1, 100, 1, 20), v("air", "air", "Air: 0 is none, 1 is air", "", 0, 1, 1, 1)],
    run: ({ m, h, air }) => {
      const light = fallTime(m, h, air === 1);
      const heavy = fallTime(5, h, air === 1);
      return { claimed: "The 5 kg ball lands first", measured: air === 1 ? `${heavy.toFixed(3)} s against ${light.toFixed(3)} s` : `Both after ${light.toFixed(3)} s`, agrees: air === 1 };
    },
    holds: false, verdictWhy: "With air the heavy ball lands first. Without air both land at the same moment, whatever their masses.",
    ask: "What does it depend on?", reasons: ["Whether there is air", "The height alone", "Nothing: it never happens"], reason: 0, question: "throw-3",
  },
  {
    id: "double-speed", answer: "Kinetic energy is ½mv², so twice the speed gives four times the energy, for any mass.", fix: "Nothing needs fixing: the claim holds, because E = ½mv² and the mass cancels from the ratio.", title: "Twice the speed", concept: "energy", keywords: "kinetic energy speed double car braking ai claim true",
    claim: "When a car doubles its speed, its kinetic energy becomes four times as large, whatever the car weighs.",
    sounds: "Four times sounds like too much.",
    inputs: [v("m", "m", "Mass of the car", "kg", 500, 3000, 50, 1200), v("v", "v", "First speed", "m/s", 1, 20, 0.5, 10)],
    run: ({ m, v: speed }) => {
      const energy = (x: number) => valueOf(equationById("kinetic-energy")!, { m, v: x });
      return { claimed: "4 times the energy", measured: `${show(energy(speed))} J becomes ${show(energy(2 * speed))} J: ${show(energy(2 * speed) / energy(speed))} times`, agrees: Math.abs(energy(2 * speed) / energy(speed) - 4) < 1e-9 };
    },
    holds: true, verdictWhy: "Your tests alone cannot cover every case. The equation does: E = ½mv², so twice the speed gives 2² = 4, and the mass cancels out.",
    ask: "Why does it hold?", reasons: ["Energy follows the square of the speed", "Heavier cars have better engines", "Energy follows the speed itself"], reason: 0, question: "power-2",
  },
  {
    id: "satellite-mass", answer: "On the same circular orbit the speed is v = √(GM/r), so the satellite’s own mass does not matter.", fix: "Nothing needs fixing while the satellite is tiny beside the planet: v = √(GM/r) has no satellite mass in it.", title: "A heavy satellite", concept: "orbits", keywords: "satellite orbit mass speed space station ai claim true",
    claim: "Two satellites on the same circular orbit move at the same speed, even if one is a thousand times heavier.",
    sounds: "You would expect the heavy one to need more speed, so that it does not fall.",
    inputs: [v("m", "m", "Mass of the second satellite", "kg", 10, 1000, 10, 1000), v("r", "r", "Distance from the centre of the Earth", "km", 6600, 42000, 100, 6800)],
    run: ({ m, r }) => {
      // Each speed comes from its own force: the pull GMm/r² must bend the path, mv²/r.
      const speed = (mass: number) => Math.sqrt((((6.674e-11 * 5.97e24 * mass) / (r * 1000) ** 2) * (r * 1000)) / mass);
      return { claimed: "Same speed", measured: `${speed(1).toFixed(1)} m/s for 1 kg, ${speed(m).toFixed(1)} m/s for ${show(m)} kg`, agrees: Math.abs(speed(m) - speed(1)) < 1e-6 };
    },
    holds: true, verdictWhy: "A heavier satellite is pulled harder, but it is also harder to turn, by the same factor. The mass cancels: v = √(GM/r). This holds as long as the satellite is tiny beside the planet.",
    ask: "Why does it hold?", reasons: ["Satellites weigh nothing in space", "The mass cancels: more pull, but more to move", "Both have the same engine"], reason: 1, question: "orbit-1",
  },
  {
    id: "circle-proof", answer: "A circular orbit at one distance cannot prove a force law: any pull towards the centre allows a circle at one speed.", fix: "Compare the orbital speeds at two distances. Only the right law gets both.", title: "A perfect circle", concept: "evidence", keywords: "perfect circular orbit proves force law correct circle ai claim evidence",
    claim: "My planet moves on a perfect circle. That proves that my force law is correct.",
    sounds: "A wrong force law should give a wrong orbit, so a beautiful orbit looks like proof.",
    inputs: [v("r", "r", "Distance of the circle", "radii", 1, 4, 0.5, 1)],
    run: ({ r }) => {
      // A circle needs v² / r = pull. Every attracting law gives some speed for which that is true.
      const speed = (pull: number) => Math.sqrt(pull * r);
      return { claimed: "Only the right law, 1 / r², gives a circle", measured: `Circle with 1 / r² at speed ${show(speed(1 / r ** 2))}. Circle with 1 / r at speed ${show(speed(1 / r))}`, agrees: false };
    },
    holds: false, verdictWhy: "Every pull towards the centre allows a circle at one special speed, also a wrong law such as 1 / r. A circle at one distance cannot tell the laws apart. Compare the speeds at two distances.",
    ask: "What would be better evidence?", reasons: ["A rounder circle", "The speed of circles at two different distances", "Watching the same circle for longer"], reason: 1, question: "gravity-4",
  },
  {
    id: "golden-angle", answer: "The golden angle is 180° × (3 − √5) = 137.50776…°. 137.5° is a rounded value.", fix: "Say “about 137.5°”, or use 180 * (3 - 5 ** 0.5) in code.", title: "The golden angle", concept: "evidence", keywords: "137.5 degrees golden angle exactly sunflower phyllotaxis seeds ai claim",
    claim: "137.5 degrees is exactly the golden angle.",
    sounds: "Most books and websites write 137.5°, and a sunflower drawn with it looks right.",
    inputs: [v("n", "n", "Number of seeds placed", "seeds", 1, 5000, 1, 1)],
    run: ({ n }) => {
      const golden = 180 * (3 - Math.sqrt(5));
      return { claimed: "0° of difference", measured: `${(n * (golden - 137.5)).toFixed(4)}° of difference after ${show(n)} ${n === 1 ? "seed" : "seeds"}`, agrees: false };
    },
    holds: false, verdictWhy: "The golden angle is 180° × (3 − √5) = 137.50776…°. It never ends, so 137.5° is a rounded value. One seed shows almost nothing, but after 1000 seeds the error has grown to 7.8°.",
    ask: "Why does the small difference matter?", reasons: ["It does not matter at all", "It adds up with every seed", "Because angles must be whole numbers"], reason: 1, question: "golden-1",
  },
  {
    id: "rough-data", answer: "Data between r = 1 and r = 1.1 cannot tell 1 / r from 1 / r². A measurement at r = 2 can: the laws give 0.5 and 0.25.", fix: "Say the data cannot decide, then measure farther away, at r = 2.", title: "Which law fits the data?", concept: "evidence", keywords: "data measurement error uncertainty insufficient evidence enough ai claim law fits",
    claim: "I measured the pull between r = 1 and r = 1.1. The data show that gravity follows 1 / r, not 1 / r².",
    sounds: "It talks about real measurements, and 1 / r does pass through all of them.",
    inputs: [v("r", "r", "Distance you measure at", "radii", 1, 1.1, 0.01, 1.05), v("e", "±", "Error of the instrument", "%", 5, 20, 1, 10)],
    run: ({ r, e }) => {
      const range = (x: number) => [x * (1 - e / 100), x * (1 + e / 100)];
      const [low, high] = [range(1 / r ** 2)[1], range(1 / r)[0]];
      const text = (x: number) => { const [a, b] = range(x); return `${a.toFixed(2)} to ${b.toFixed(2)}`; };
      return { claimed: `1 / r gives ${text(1 / r)}`, measured: `1 / r² gives ${text(1 / r ** 2)}${low >= high ? ": the two overlap" : ""}`, agrees: low >= high ? null : true };
    },
    holds: null, verdictWhy: "Both laws fit inside the error of every measurement that is possible here. The data do not support 1 / r, and they do not refute it. At r = 2 the laws give 0.5 and 0.25, and even a rough instrument could decide.",
    ask: "What would decide it?", reasons: ["More measurements close to r = 1 with the same instrument", "One measurement much farther away, at r = 2", "A longer explanation"], reason: 1, question: "evidence-1",
  },
];

export const claimById = (id: string) => CLAIMS.find((item) => item.id === id);
