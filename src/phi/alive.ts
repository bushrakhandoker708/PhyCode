import { runOf } from "../labs/physics.ts";
import { t, type T } from "./words.ts";

/**
 * Phi as a living creature on the page: what it feels, what it does when it is touched, and how high it jumps.
 * Everything in here is a picture and a game. It never reads or changes code, an experiment, a mark or an attempt.
 */
export const aliveOn = () => process.env.NEXT_PUBLIC_PHI_ALIVE === "1";

export type Emotion = "neutral" | "happy" | "curious" | "excited" | "surprised" | "confused" | "thinking" | "sleepy" | "asleep" | "playful" | "focused" | "proud" | "embarrassed" | "concerned" | "laughing";
export type Activity = "idle" | "observing" | "playing" | "petted" | "dragged" | "falling" | "flying" | "jumping" | "sleeping";
export type Part = "head" | "nose" | "cheek" | "feather" | "tail" | "wing" | "belly" | "feet";
export type Planet = "earth" | "moon" | "mars";
export type Act = "pat" | "boop" | "smile" | "ruffle" | "turn" | "flutter" | "tickle" | "hop" | "dodge" | "yawn" | "wake" | "shake" | "dance" | "land" | "look" | "cheer" | "miss" | "balance" | "point";

/** A face, in the measures of the model. The first ones are the ten poses of the character package. */
export interface Face {
  /** How open each eye is. 0 is closed. */
  open: [number, number];
  /** What a closed eye looks like. */
  shut: "smile" | "sleep";
  brow: number;
  /** Both brows inwards (sad, above 0) or outwards (sharp, below 0), and both the same way. */
  tilt: number;
  skew: number;
  beak: number;
  crest: number;
  /** Below 0 the wings are up. */
  wing: number;
  nod: number;
  roll: number;
}
const face = (open: number | [number, number], more: Partial<Face> = {}): Face => ({ open: typeof open === "number" ? [open, open] : open, shut: "smile", brow: 0, tilt: 0, skew: 0, beak: 0, crest: 0.02, wing: 0.18, nod: 0, roll: 0, ...more });
export const FACES: Record<Emotion, Face> = {
  neutral: face(0.94),
  happy: face(0.9, { brow: 0.02, beak: 0.05, crest: -0.06, wing: 0.05, roll: 0.06 }),
  curious: face([0.8, 1.02], { brow: 0.03, skew: 0.22, beak: 0.03, crest: -0.1, wing: 0.4, roll: -0.2 }),
  excited: face(1.08, { brow: 0.04, beak: 0.09, crest: -0.18, wing: -0.35, nod: -0.04 }),
  surprised: face(1.14, { brow: 0.05, beak: 0.11, crest: -0.24, wing: -0.28, nod: -0.06 }),
  confused: face(0.78, { brow: -0.02, tilt: 0.4, skew: 0.1, crest: 0.24, roll: 0.24 }),
  thinking: face(0.7, { brow: -0.03, skew: -0.22, crest: 0.2, wing: 0.7, roll: 0.14 }),
  sleepy: face(0.3, { shut: "sleep", brow: -0.03, tilt: 0.12, crest: 0.4, wing: 0.7, nod: 0.12 }),
  asleep: face(0, { shut: "sleep", crest: 0.62, wing: 1.1, nod: 0.26, roll: -0.2 }),
  playful: face([1, 0.86], { brow: 0.03, skew: -0.16, beak: 0.05, crest: -0.12, wing: 0.1, roll: 0.14 }),
  focused: face(0.72, { brow: -0.03, tilt: -0.4, beak: 0, crest: 0.12, wing: 0.42 }),
  proud: face(0, { beak: 0.07, crest: -0.2, wing: -0.3, nod: -0.12 }),
  embarrassed: face(0.66, { brow: -0.01, tilt: 0.34, crest: 0.34, wing: 0.6, nod: 0.12, roll: 0.16 }),
  concerned: face(0.86, { tilt: 0.42, crest: 0.2, wing: 0.4 }),
  laughing: face(0, { beak: 0.12, crest: -0.12, wing: -0.2, nod: -0.05 }),
};

/** A soft spring. It overshoots a little and comes to rest, the same way on a slow and on a fast computer. */
export class Spring {
  v = 0;
  to: number;
  constructor(public x: number, private stiff: number, private damp: number) {
    this.to = x;
  }
  step(dt: number) {
    const n = Math.max(1, Math.ceil(Math.min(0.1, dt) / 0.004));
    const h = Math.min(0.1, dt) / n;
    for (let i = 0; i < n; i++) {
      this.v += ((this.to - this.x) * this.stiff - this.v * this.damp) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  jump(x: number) {
    this.x = this.to = x;
    this.v = 0;
  }
}

// ---------- The jump ----------
export const PLANETS: Record<Planet, { name: T; g: number }> = {
  earth: { name: t("Earth", "পৃথিবী"), g: 9.8 },
  mars: { name: t("Mars", "মঙ্গল"), g: 3.71 },
  moon: { name: t("Moon", "চাঁদ"), g: 1.62 },
};
/** Phi is as tall as a school ruler, and leaves the ground at the same speed everywhere: the legs push equally hard. */
export const TALL = 0.3;
export const PUSH = 1.05;
/** The jump of the physics engine of the laboratory: a throw straight up. Height in metres, time in seconds. */
export function jumpOn(planet: Planet) {
  const run = runOf("projectile", { v: PUSH, angle: 90, g: PLANETS[planet].g });
  return { time: run.length, height: run.at(run.length / 2).y as number, at: (s: number) => run.at(s).y as number };
}

// ---------- What it says ----------
/** Short words for a touch. Two or three each, and most touches say nothing. The recorded voice has the English ones. */
export const SAYS = {
  hello: [t("Oh! Hello there.", "ওহ! হ্যালো।"), t("Hmm?", "হুম?"), t("Hey!", "এই যে!")],
  stroke: [t("Okay, that's nice.", "আহা, ভালো লাগছে।"), t("Don't stop. This is important research.", "থেমো না। এটা জরুরি গবেষণা।")],
  nose: [t("Boop!", "টুং!"), t("That was my beak.", "ওটা আমার ঠোঁট।")],
  cheek: [t("Hehe!", "হিহি!"), t("Hey!", "এই যে!")],
  feather: [t("Careful! That's my pencil.", "সাবধান! ওটা আমার পেন্সিল।"), t("It bends. I checked.", "ওটা বাঁকে। আমি পরীক্ষা করেছি।")],
  tail: [t("You mean my tail?", "মানে আমার লেজটা?"), t("I was using that!", "ওটা তো আমার লাগছিল!")],
  wing: [t("Want to see me fly?", "আমার ওড়া দেখবে?"), t("Whoa!", "আরে!")],
  belly: [t("Okay, okay! You win!", "আচ্ছা আচ্ছা! তুমিই জিতলে!"), t("Hehe! Stop! No, don't stop.", "হিহি! থামো! না, থেমো না।")],
  hold: [t("What are you planning?", "কী মতলব তোমার?")],
  lift: [t("Where are we going?", "আমরা কোথায় যাচ্ছি?"), t("Whoa!", "আরে!")],
  land: [t("Gravity. Every time.", "মহাকর্ষ। প্রতিবারই।"), t("One more time?", "আরেকবার?")],
  doze: [t("Just resting my equations…", "সমীকরণগুলোকে একটু জিরোতে দিচ্ছি…")],
  wake: [t("Did we discover something?", "আমরা কি কিছু আবিষ্কার করলাম?"), t("Oh!", "ওহ!")],
  dodge: [t("You missed!", "লাগেনি!"), t("Too slow!", "ধরতে পারলে না!")],
  again: [t("Again?", "আবার?")],
  jump: [t("Of course!", "অবশ্যই!")],
  angle: [t("Pick the first angle.", "প্রথম কোণটা বেছে নাও।")],
  python: [t("Let's write some Python.", "চলো, একটু পাইথন লিখি।")],
  spin: [t("My coordinates!", "আমার স্থানাঙ্ক!")],
  moon: [t("Whoa! Same jump. Different gravity.", "আরে! একই লাফ। শুধু মহাকর্ষ আলাদা।")],
  spark: [t("Wait a second.", "এক সেকেন্ড।"), t("Is that a spark?", "ওটা কি একটা আলো?")],
  caught: [t("Aha!", "ধরেছি!"), t("Got it!", "পেয়ে গেছি!")],
  missed: [t("Almost!", "প্রায় হয়ে গিয়েছিল!"), t("It moved!", "ওটা সরে গেল!")],
} satisfies Record<string, T[]>;
export type Say = keyof typeof SAYS;
/** The next words for this touch: never the same twice in a row. The first touch always gets words, later ones only sometimes. */
export function sayFor(key: Say, count: number): T | null {
  const list = SAYS[key];
  return count < list.length ? list[count] : count % 3 === 0 ? list[(count / 3) % list.length | 0] : null;
}

// ---------- Calling it ----------
/** Other buttons ("Play with Phi") call the living one. False when it is not on this page, so that they can do what they did before. */
export const calling = { wanted: false, come: null as (() => void) | null };
export const callPhi = () => (calling.come ? (calling.come(), true) : false);

/** "Can we calculate that?", asked after a jump. */
export const wantsCode = (text: string) => /calculat|work (it|that|this) out|python|\bcode\b|prove (it|that)|hisab|হিসাব|কোড|পাইথন/i.test(text);

// ---------- The spark ----------
/** Where the spark flies by itself, `s` seconds after it left the feather: -1 to 1 in both directions. It gets slower, so that everybody can be caught in the end. */
export const roam = (s: number) => {
  const a = 5.2 * (1 - Math.exp(-s / 6)) + s * 0.55;
  return { x: Math.sin(a), y: Math.sin(a * 1.63 + 0.8) };
};
/** Does this try work? The first one may miss, two misses in a row are enough. `luck` is from 0 to 1. */
export const catches = (tries: number, luck: number) => tries >= 2 || luck > 0.45;
/** A leap that is highest at `high`: how fast up, and how long until the top. All in the same units as `g`. */
export const leapTo = (high: number, g: number) => ({ up: Math.sqrt(2 * g * high), time: Math.sqrt((2 * high) / g) });

// ---------- What it does ----------
/** What one gesture adds to the body at `k`, from 0 (it begins) to 1 (it is over). The springs of the body make it soft. */
export interface Move { emotion?: Emotion; squash?: number; yaw?: number; roll?: number; pitch?: number; flap?: number; wing?: number; /** One wing alone, up to the side of the picture. */ arm?: number; cross?: number; nod?: number; tilt?: number; turn?: number; crest?: { x: number; z: number }; blink?: number; look?: { x: number; y: number }; beak?: number }
const wave = (k: number, times: number) => Math.sin(k * Math.PI * 2 * times) * (1 - k);
const during = (k: number, from: number, to: number) => k >= from && k < to;
export const ACTS: Record<Act, { time: number; at: (k: number, side: number) => Move }> = {
  // Pressed together first, then two blinks, and only then it looks up.
  pat: { time: 1.5, at: (k) => ({ emotion: k < 0.25 ? "surprised" : "happy", squash: k < 0.1 ? 0.84 : 1, blink: during(k, 0.02, 0.12) || during(k, 0.2, 0.27) ? 1 : 0, nod: k < 0.12 ? 0.2 : k < 0.7 ? -0.12 : 0, crest: during(k, 0.3, 0.42) ? { x: 0.7, z: 0 } : during(k, 0.42, 0.54) ? { x: -0.7, z: 0 } : undefined }) },
  boop: { time: 1.5, at: (k) => ({ emotion: k < 0.62 ? "surprised" : "laughing", cross: k < 0.6 ? 1 : 0, nod: k < 0.08 ? -0.22 : 0, squash: during(k, 0.6, 0.68) ? 0.9 : 1 }) },
  smile: { time: 1.4, at: (k, side) => ({ emotion: k < 0.15 ? "surprised" : "laughing", turn: k < 0.75 ? side * 0.55 : 0, tilt: k < 0.75 ? -side * 0.2 : 0 }) },
  ruffle: { time: 1.5, at: (k) => ({ emotion: k < 0.5 ? "surprised" : "embarrassed", look: k < 0.6 ? { x: 0, y: 1 } : undefined, nod: k < 0.5 ? -0.16 : 0 }) },
  // It turns to see who holds its tail: the head first, the body later, and then back again.
  turn: { time: 2.2, at: (k) => ({ emotion: k < 0.6 ? "surprised" : "playful", turn: k < 0.62 ? -0.12 : 0, yaw: during(k, 0.12, 0.64) ? -0.42 : 0, look: k < 0.6 ? { x: -1, y: -0.5 } : undefined, squash: during(k, 0.1, 0.18) ? 0.92 : 1, flap: during(k, 0.12, 0.3) ? 0.5 : 0 }) },
  flutter: { time: 1.6, at: (k) => ({ emotion: "excited", wing: k < 0.18 ? -1.1 : 0, flap: during(k, 0.18, 0.75) ? 0.9 : 0, squash: during(k, 0.2, 0.7) ? 1.05 : 1 }) },
  tickle: { time: 1.8, at: (k) => ({ emotion: "laughing", roll: 0.24 * wave(k, 5), squash: 1 - 0.09 * Math.abs(wave(k, 5)), wing: -0.3 * Math.abs(wave(k, 4)), nod: -0.1 }) },
  hop: { time: 1.1, at: (k) => ({ emotion: k < 0.2 ? "focused" : "excited" }) },
  dodge: { time: 1.2, at: (k, side) => ({ emotion: "playful", roll: k < 0.35 ? -side * 0.3 : 0, turn: during(k, 0.4, 0.95) ? -side * 0.5 : 0, look: k > 0.4 ? { x: -side, y: 0.1 } : undefined }) },
  // On one leg, wings out, and it nearly works.
  balance: { time: 2.6, at: (k) => ({ emotion: k < 0.7 ? "focused" : k < 0.82 ? "surprised" : "proud", roll: k < 0.7 ? 0.2 + 0.07 * Math.sin(k * 24) : k < 0.82 ? -0.3 : 0, wing: k < 0.8 ? -0.9 : 0, tilt: k < 0.7 ? -0.2 : 0 }) },
  point: { time: 2, at: (k) => ({ emotion: k < 0.8 ? "excited" : "happy", arm: k < 0.85 ? -1.5 : 0, turn: -0.35, tilt: -0.12, look: { x: k > 0.35 && k < 0.6 ? 0 : -1, y: k > 0.35 && k < 0.6 ? 0 : -0.5 } }) },
  yawn: { time: 2.4, at: (k) => ({ emotion: "sleepy", beak: during(k, 0.15, 0.6) ? 0.17 : 0, nod: during(k, 0.1, 0.62) ? -0.26 : 0.1, wing: during(k, 0.2, 0.6) ? -0.7 : 0, squash: during(k, 0.15, 0.6) ? 1.06 : 0.95, blink: during(k, 0.2, 0.6) ? 1 : 0 }) },
  // One eye, a shake of the feather, and then awake.
  wake: { time: 2.4, at: (k) => ({ emotion: k < 0.4 ? "sleepy" : k < 0.65 ? "surprised" : "curious", blink: during(k, 0.3, 0.36) || during(k, 0.44, 0.5) ? 1 : 0, squash: k < 0.35 ? 0.9 : during(k, 0.42, 0.52) ? 1.1 : 1, crest: during(k, 0.5, 0.58) ? { x: 0.8, z: 0 } : during(k, 0.58, 0.66) ? { x: -0.8, z: 0 } : undefined }) },
  shake: { time: 1.6, at: (k) => ({ emotion: k < 0.7 ? "confused" : "embarrassed", roll: 0.36 * wave(k, 3), tilt: -0.3 * wave(k, 2.5), look: { x: Math.sin(k * 22) * (1 - k), y: Math.cos(k * 22) * (1 - k) } }) },
  dance: { time: 4.2, at: (k) => ({ emotion: k > 0.85 ? "proud" : "happy", roll: 0.3 * Math.sin(k * Math.PI * 8), tilt: -0.22 * Math.sin(k * Math.PI * 8 - 0.7), wing: Math.sin(k * Math.PI * 8) > 0 ? -0.9 : 0, squash: 1 - 0.09 * Math.abs(Math.sin(k * Math.PI * 8)), yaw: during(k, 0.5, 0.75) ? 0.6 * Math.sin(k * Math.PI * 16) : 0 }) },
  land: { time: 1.1, at: (k) => ({ emotion: k < 0.3 ? "surprised" : "embarrassed", blink: k < 0.12 ? 1 : 0, wing: k < 0.25 ? -0.7 : 0, nod: k < 0.16 ? 0.22 : 0 }) },
  look: { time: 2, at: (k) => ({ emotion: "thinking", look: { x: 0.2, y: 1 }, wing: k > 0.2 && k < 0.8 ? -0.6 : 0, nod: -0.12 }) },
  cheer: { time: 1.6, at: (k) => ({ emotion: k < 0.7 ? "excited" : "proud", flap: during(k, 0.1, 0.6) ? 0.8 : 0, roll: 0.1 * wave(k, 3) }) },
  miss: { time: 1.5, at: (k) => ({ emotion: k < 0.35 ? "surprised" : "confused", tilt: k > 0.35 ? 0.16 : 0 }) },
};
