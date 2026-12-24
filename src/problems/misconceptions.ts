/**
 * Known wrong ideas behind wrong code, each written as the function it leads to.
 * A cause is named only when that function gives the student's own numbers at every tested point, so it is a measurement of what the code
 * does and not a reading of how it is written. No AI here.
 */
export type Category = "factor" | "power" | "part" | "units" | "brackets" | "special" | "unused" | "swapped";
export const CATEGORIES: Record<Category, { name: string; question: string }> = {
  factor: { name: "a constant factor is off", question: "Every answer is wrong by the same number of times. Where in the physics does that number come from?" },
  power: { name: "a wrong power", question: "What relationship between this input and the answer would explain the physics column?" },
  part: { name: "a part of the physics is missing", question: "What happens in the real situation that your code does not count?" },
  units: { name: "mixed-up units", question: "Which unit does each number in your code have when Python uses it?" },
  brackets: { name: "Python calculates in another order", question: "In which order does Python work out your line? Which part is really divided?" },
  special: { name: "a special case is missing", question: "Your formula works for ordinary cases. What should happen when the situation is impossible?" },
  unused: { name: "an input is never used", question: "If you change only this input, should the answer change?" },
  swapped: { name: "two things are swapped", question: "Which quantity should grow here, and which should shrink?" },
};

export interface Slip {
  id: string;
  category: Category;
  /** The wrong idea in one sentence, shown only after the student had a chance to find it. */
  idea: string;
  /** Phi's question. It points at the physics and does not give the repair away. */
  ask: string;
}
interface Family {
  slips: (Slip & { on: string })[];
  /** What the code gives when the ideas in `off` are wrong. NaN: Python stops there. */
  give: (args: number[], off: Set<string>) => number;
}
const G = 9.81;
const REACT = 0.7;
const s = (on: string, category: Category, idea: string, ask: string): Slip & { on: string } => ({ id: on, on, category, idea, ask });

const square = s("no-square", "power", "The speed is used once instead of squared.", "What relationship between speed and energy would explain the physics column?");

export const FAMILIES: Record<string, Family> = {
  "kinetic-energy": {
    slips: [
      square,
      s("no-half", "factor", "The one half is missing. While the speed builds up from zero, its average is only half of the final speed.", "Every answer is twice too large. A push builds the speed up from zero. What is the average speed on the way?"),
      s("cube", "power", "The speed is multiplied in three times instead of twice.", "How many times is the speed multiplied in your line, and how many times should it be?"),
      s("all-squared", "power", "The whole product is squared, not only the speed.", "What does your square belong to: only the speed, or the mass and the half as well?"),
      s("swap", "swapped", "The mass is squared instead of the speed.", "Which of the two inputs should matter more when it doubles?"),
      s("no-mass", "unused", "The mass is not used.", "Should a truck and a bicycle at the same speed carry the same energy?"),
      s("kmh", "units", "The speed is turned from km/h into m/s, but it is already in m/s.", "In which unit does the problem give the speed?"),
      s("double", "factor", "The product is doubled instead of halved.", "Your answers are four times too large. Is the ½ on the right side of the division?"),
    ],
    give: ([m, v], off) => {
      if (off.has("kmh")) v /= 3.6;
      if (off.has("swap")) [m, v] = [v, m];
      const p = off.has("no-square") ? v : off.has("cube") ? v ** 3 : v * v;
      const x = (off.has("no-mass") ? 1 : m) * p;
      const half = off.has("no-half") ? 1 : off.has("double") ? 2 : 0.5;
      return off.has("all-squared") ? (half * m * v) ** 2 : half * x;
    },
  },
  "braking-distance": {
    slips: [
      s("no-square", "power", "The speed is used once instead of squared.", "A car at twice the speed needs more time to stop, and covers more ground in every second of it. What does that do to the distance?"),
      s("no-half", "factor", "The 2 is missing. While braking, the average speed is only half of the first speed.", "Every distance is twice too long. What is the average speed of a car that slows down to zero?"),
      s("no-g", "part", "The friction coefficient is used as if it were the braking in m/s². It has to be multiplied by g.", "mu has no unit. How do you get metres per second squared out of it?"),
      s("no-mu", "unused", "The grip of the road is not used.", "Should a car stop as quickly on ice as on a dry road?"),
      s("brackets", "brackets", "Python divides by 2 first and then multiplies by the braking.", "In v * v / 2 * a, is a in the bottom of the fraction?"),
      s("kmh", "units", "The speed is turned from km/h into m/s, but it is already in m/s.", "In which unit does the problem give the speed?"),
      s("time", "swapped", "This is the time until the car stops, not the distance.", "Is your answer in metres or in seconds?"),
    ],
    give: ([v, mu], off) => {
      if (off.has("kmh")) v /= 3.6;
      const a = (off.has("no-mu") ? 1 : mu) * (off.has("no-g") ? 1 : G);
      if (off.has("time")) return v / a;
      const top = off.has("no-square") ? v : v * v;
      const two = off.has("no-half") ? 1 : 2;
      return off.has("brackets") ? (top / two) * a : top / (two * a);
    },
  },
  "fall-time": {
    slips: [
      s("no-root", "power", "The square root is missing: this is t², not t.", "Four times the height gives you four times the time. Look at the physics column. What undoes a square?"),
      s("no-two", "factor", "The 2 from h = ½·g·t² is lost.", "Every time is too short by the same factor. What happens to the ½ when you turn the equation around?"),
      s("half", "factor", "The ½ is kept on the wrong side, so the height is divided by 2 instead of multiplied.", "To bring ½ to the other side of the equation, do you multiply by 2 or divide by 2?"),
      s("upside", "swapped", "The height and g are swapped in the fraction.", "Your code says that a higher bridge gives a shorter fall. Which quantity belongs on top?"),
      s("no-g", "part", "Gravity is left out.", "Would a stone take the same time on the Moon?"),
      s("steady", "part", "The fall is treated as a steady speed.", "Does a falling stone keep the same speed all the way down?"),
      s("brackets", "brackets", "Python divides by 2 first and then multiplies by g.", "In h / 0.5 * g or 2 * h / 9.81, which part is divided by g?"),
    ],
    give: ([h], off) => {
      if (off.has("steady")) return h / G;
      if (off.has("upside")) return Math.sqrt((2 * G) / h);
      const g = off.has("no-g") ? 1 : G;
      const two = off.has("no-two") ? 1 : off.has("half") ? 0.5 : 2;
      const x = off.has("brackets") ? two * h * g : (two * h) / g;
      return off.has("no-root") ? x : Math.sqrt(x);
    },
  },
  "latest-brake": {
    slips: [
      s("no-reaction", "part", "The reaction time of 0.7 s is not counted.", "Your answer is 0.7 s too late every time. What does the car do between the decision and the first moment of braking?"),
      s("no-square", "power", "The braking distance uses the speed once instead of squared.", "If the speed doubles, does the braking distance only double?"),
      s("no-half", "factor", "The braking distance is v² / a instead of v² / (2a).", "While braking, the car gets slower all the time. What is its average speed?"),
      s("no-braking", "part", "The braking distance is not counted.", "Does the car stand still at the moment the brakes start?"),
      s("brackets", "brackets", "In the braking distance Python divides by 2 first and then multiplies by a.", "Is a in the bottom of the fraction in your line? Would stronger brakes make your stopping distance longer?"),
      s("no-guard", "special", "When it is already too late, the code gives a time in the past instead of −1.", "What does a time below zero mean for the driver? What does the problem ask for then?"),
      s("strict", "special", "An answer of exactly 0 s is treated as too late.", "If the driver must decide right now, is it already too late?"),
      s("late-reaction", "swapped", "The reaction time is added instead of taken away.", "Does a slow reaction give the driver more time or less?"),
      s("metres", "swapped", "This is the distance that is left, not the time.", "Is your answer in metres or in seconds?"),
    ],
    give: ([v, D, a], off) => {
      const top = off.has("no-square") ? v : v * v;
      const two = off.has("no-half") ? 1 : 2;
      const brake = off.has("no-braking") ? 0 : off.has("brackets") ? (top / two) * a : top / (two * a);
      const react = off.has("no-reaction") ? 0 : off.has("late-reaction") ? -REACT : REACT;
      const t = off.has("metres") ? D - brake - react * v : (D - brake) / v - react;
      if (off.has("no-guard")) return t;
      return t < 0 || (off.has("strict") && Math.abs(t) < 1e-9) ? -1 : t;
    },
  },
  "clear-the-wall": {
    slips: [
      s("degrees", "units", "The angle is used in degrees, but math.tan and math.cos expect radians.", "What does math.cos(90) give in Python? Which unit does it expect?"),
      s("no-guard", "special", "The case where the wall is above the line of flight is not handled.", "A ball never rises above the straight line it was kicked along. What if the wall does?"),
      s("no-half", "factor", "The 2 in g·d² / (2·v²·cos²θ) is lost.", "Every speed is wrong by the same factor, about 1.41. Which number has that as its square root?"),
      s("no-wall", "unused", "The height of the wall is not used.", "Should a higher wall need a faster kick?"),
      s("cos-once", "power", "The cosine is used once instead of squared.", "The speed along the ground is v · cos θ, and it is squared. What is squared then?"),
      s("no-root", "power", "The square root is missing: this is v², not v.", "Compare your answer with the physics column. What did you forget to undo?"),
    ],
    give: ([d, h, deg], off) => {
      const t = off.has("degrees") ? deg : (deg * Math.PI) / 180;
      const rise = d * Math.tan(t) - (off.has("no-wall") ? 0 : h);
      const cos = off.has("cos-once") ? Math.cos(t) : Math.cos(t) ** 2;
      const x = (G * d * d) / ((off.has("no-half") ? 1 : 2) * cos * rise);
      if (rise <= 0 && !off.has("no-guard")) return -1;
      return off.has("no-root") ? x : Math.sqrt(x);
    },
  },
};

/** Every single wrong idea first, then two at once. */
export function sets(id: string): string[][] {
  const all = FAMILIES[id]?.slips.map(({ on }) => on) ?? [];
  return [...all.map((one) => [one]), ...all.flatMap((one, i) => all.slice(i + 1).map((two) => [one, two]))];
}
export const slipOf = (id: string, on: string) => FAMILIES[id].slips.find((slip) => slip.on === on)!;
