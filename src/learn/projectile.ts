/**
 * "Bring your own problem" for projectile motion. A student's own words are read by fixed patterns, never by a language model,
 * so every number on the page can be traced to a word they typed or to a stated assumption.
 * Model: a point mass in uniform gravity, no air resistance, flat ground below the launch point.
 */
export type Ask = "height" | "range" | "time";
export interface Problem {
  speed?: number;
  angle?: number;
  height: number;
  g: number;
  asks: Ask[];
  /** What was read, in the student's words, for the "known quantities" table. */
  read: { name: string; value: string; from: string }[];
  assumptions: string[];
  missing: string[];
  /** Why the problem is outside this model, when it is. */
  outside?: string;
}

const NUM = String.raw`(\d+(?:[.,]\d+)?)`;
const num = (text: string) => Number(text.replace(",", "."));

export function readProblem(input: string): Problem {
  const text = input.replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  const read: Problem["read"] = [];
  const assumptions: string[] = [];
  const missing: string[] = [];

  let speed: number | undefined;
  const speedMatch = new RegExp(`${NUM}\\s*(m\\/s|ms-1|ms⁻¹|m s-1|m s⁻¹|metres? per second|meters? per second|km\\/h|kmph|km per hour)`, "i").exec(text);
  if (speedMatch) {
    const km = /km/i.test(speedMatch[2]);
    speed = km ? num(speedMatch[1]) / 3.6 : num(speedMatch[1]);
    read.push({ name: "Launch speed v", value: `${round(speed)} m/s`, from: speedMatch[0] });
  }

  let angle: number | undefined;
  const angleMatch = new RegExp(`${NUM}\\s*(°|degrees?|deg\\b)`, "i").exec(text) ?? new RegExp(`angle of ${NUM}`, "i").exec(text);
  if (angleMatch) {
    angle = num(angleMatch[1]);
    read.push({ name: "Launch angle θ", value: `${angle}°`, from: angleMatch[0] });
    if (!angleMatch[2]) assumptions.push("The angle is in degrees, measured up from the ground.");
  } else if (/horizontal(ly)?/.test(lower) && !/horizontal distance/.test(lower.replace(/horizontally/g, ""))) {
    angle = 0;
    read.push({ name: "Launch angle θ", value: "0°", from: "horizontally" });
  } else if (/straight up|vertically( upward)?/.test(lower)) {
    angle = 90;
    read.push({ name: "Launch angle θ", value: "90°", from: /straight up/.test(lower) ? "straight up" : "vertically" });
  }

  let height = 0;
  if (/height of|cliff|building|tower|table|roof|above the ground|high\b|tall\b|bridge/.test(lower)) {
    const heightMatch = new RegExp(`${NUM}\\s*(m|metres?|meters?)\\b(?!\\s*\\/|\\s*per|\\s*s-1)`, "i").exec(text);
    if (heightMatch) {
      height = num(heightMatch[1]);
      read.push({ name: "Launch height h₀", value: `${height} m`, from: heightMatch[0] });
    }
  }
  if (!height) assumptions.push("It lands at the same height it was launched from.");

  let g = 9.81;
  const gMatch = new RegExp(`\\bg\\s*(?:=|as|is|to be)\\s*${NUM}`, "i").exec(text);
  if (gMatch) {
    g = num(gMatch[1]);
    read.push({ name: "Gravity g", value: `${g} m/s²`, from: gMatch[0] });
  } else if (/\bmoon\b/.test(lower)) {
    g = 1.62;
    read.push({ name: "Gravity g", value: "1.62 m/s²", from: "Moon" });
  } else if (/\bmars\b/.test(lower)) {
    g = 3.71;
    read.push({ name: "Gravity g", value: "3.71 m/s²", from: "Mars" });
  } else assumptions.push("Gravity is 9.81 m/s², near Earth's surface.");
  assumptions.push("No air resistance, wind or spin.");

  const asks: Ask[] = [];
  if (/max(imum)? height|highest|how high|greatest height|peak/.test(lower)) asks.push("height");
  if (/range|how far|horizontal distance|distance|lands? .*from/.test(lower)) asks.push("range");
  if (/time of flight|how long|time taken|in the air|flight time|\btime\b/.test(lower)) asks.push("time");

  let outside: string | undefined;
  if (/air resistance|drag|friction|wind/.test(lower) && !/no air resistance|neglect|ignore|without air/.test(lower))
    outside = "Air resistance is mentioned, and this model leaves it out. The answer below is for no air, so the real throw would fall shorter.";
  if (speed === undefined && angle === undefined && /spring|circuit|current|charge|lens|pendulum|orbit|wave|temperature|pressure|incline|slope/.test(lower))
    outside = "PhyCode can turn projectile problems into experiments so far: a launch speed, an angle and gravity. This problem looks like a different topic.";

  if (speed === undefined) missing.push("The launch speed, for example 30 m/s.");
  if (angle === undefined) missing.push("The launch angle, for example 45°, or the word horizontally.");
  if (angle !== undefined && (angle < 0 || angle > 90)) missing.push("An angle between 0° and 90°.");
  if (speed !== undefined && (speed <= 0 || speed > 2000)) missing.push("A launch speed above 0 and up to 2,000 m/s.");
  if (!(g > 0 && g < 300)) missing.push("A positive gravity, up to 300 m/s².");

  return { speed, angle, height, g, asks: asks.length ? asks : ["height", "range", "time"], read, assumptions, missing, outside };
}

export interface Flight {
  vx: number;
  vy: number;
  time: number;
  top: number;
  range: number;
  topTime: number;
}
/** Where and when it lands: the larger root of h₀ + v_y t − ½ g t² = 0. */
export function fly(speed: number, angleDeg: number, g: number, height = 0): Flight {
  const a = (angleDeg * Math.PI) / 180;
  const vx = speed * Math.cos(a);
  const vy = speed * Math.sin(a);
  const time = (vy + Math.sqrt(vy * vy + 2 * g * height)) / g;
  const topTime = Math.max(0, vy / g);
  return { vx, vy, time, topTime, top: height + (vy > 0 ? (vy * vy) / (2 * g) : 0), range: vx * time };
}
export const pathOf = (speed: number, angleDeg: number, g: number, height = 0, parts = 60) => {
  const f = fly(speed, angleDeg, g, height);
  return Array.from({ length: parts + 1 }, (_, i) => {
    const t = (f.time * i) / parts;
    return { x: f.vx * t, y: Math.max(0, height + f.vy * t - 0.5 * g * t * t) };
  });
};

export const round = (x: number, places = 2) => Math.round(x * 10 ** places) / 10 ** places;

/** The Python a student could write for the same calculation. */
export const pythonFor = (p: { speed: number; angle: number; g: number; height: number }) => `import math

v = ${round(p.speed, 3)}        # launch speed, m/s
angle = ${p.angle}       # degrees above the ground
g = ${p.g}         # m/s²
h0 = ${p.height}         # launch height, m

vx = v * math.cos(math.radians(angle))
vy = v * math.sin(math.radians(angle))
t = (vy + math.sqrt(vy**2 + 2 * g * h0)) / g   # time in the air
print("time in the air:", round(t, 2), "s")
print("maximum height:", round(h0 + vy**2 / (2 * g), 2), "m")
print("range:", round(vx * t, 2), "m")
`;

/** The coding challenge: the student writes max_height(v, angle) for flat ground and g = 9.81. These are its test points. */
export const CHALLENGE_FN = "max_height";
export const CHALLENGE_STARTER = `def ${CHALLENGE_FN}(v, angle):
    # v in m/s, angle in degrees, g = 9.81 m/s², no air.
    # sin() and radians() are available.
    return 0
`;
export const challengePoints = (p: { speed: number; angle: number }) => [
  [round(p.speed, 3), p.angle],
  [20, 45],
  [15, 90],
  [30, 0],
  [12.5, 30],
];
export const challengeAnswer = ([v, angle]: number[]) => fly(v, angle, 9.81).top;

/** A new question of the same kind with other numbers, for practice without help. */
export function practiceFrom(p: { speed: number; angle: number }, seed = 1) {
  const angles = [30, 40, 50, 60, 35, 55].filter((a) => a !== p.angle);
  const angle = angles[seed % angles.length];
  const speed = Math.max(5, Math.round(p.speed) + 5 * ((seed % 3) + 1));
  const f = fly(speed, angle, 9.81);
  return { speed, angle, text: `A stone is thrown at ${speed} m/s at ${angle}° above flat ground. How far away does it land? (g = 9.81 m/s², no air)`, answer: f.range };
}
