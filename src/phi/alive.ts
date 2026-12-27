import { runOf } from "../labs/physics.ts";
import { t, type T } from "./words.ts";

/**
 * Phi as a living creature on the page: what it feels, what it does when it is touched, and how high it jumps.
 * Everything in here is a picture and a game. It never reads or changes code, an experiment, a mark or an attempt.
 */
export const aliveOn = () => process.env.NEXT_PUBLIC_PHI_ALIVE === "1";

export type Emotion = "neutral" | "happy" | "curious" | "excited" | "surprised" | "confused" | "thinking" | "sleepy" | "asleep" | "playful" | "focused" | "proud" | "embarrassed" | "concerned" | "laughing" | "startled" | "suspicious" | "relieved" | "squint" | "annoyed" | "listening" | "celebrating";
export type Activity = "idle" | "observing" | "playing" | "petted" | "dragged" | "falling" | "flying" | "jumping" | "sleeping";
export type Part = "head" | "nose" | "cheek" | "feather" | "tail" | "wing" | "belly" | "feet";
export type Planet = "earth" | "moon" | "mars";
export type Act = "pat" | "boop" | "smile" | "ruffle" | "turn" | "flutter" | "tickle" | "hop" | "dodge" | "yawn" | "wake" | "shake" | "dance" | "land" | "look" | "cheer" | "miss" | "balance" | "point" | "soft" | "inspect" | "reach" | "sneeze" | "peek" | "count" | "nuzzle" | "shield" | "guard" | "huff" | "nudge";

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
  proud: face(0, { shut: "sleep", beak: 0.07, crest: -0.2, wing: -0.3, nod: -0.12 }),
  embarrassed: face(0.66, { brow: -0.01, tilt: 0.34, crest: 0.34, wing: 0.6, nod: 0.12, roll: 0.16 }),
  concerned: face(0.86, { tilt: 0.42, crest: 0.2, wing: 0.4 }),
  startled: face(1.2, { brow: 0.06, tilt: 0.16, beak: 0.13, crest: -0.3, wing: -0.55, nod: -0.1 }),
  suspicious: face([0.42, 0.62], { brow: -0.03, skew: -0.2, crest: 0.16, wing: 0.55, roll: 0.16 }),
  relieved: face(0, { shut: "sleep", brow: 0, beak: 0.05, crest: 0.16, wing: 0.42, nod: 0.05 }),
  squint: face(0.34, { brow: -0.05, tilt: -0.22, crest: 0.3, wing: 0.3, nod: 0.06 }),
  // Annoyed only in play: one eye still looks whether you are laughing.
  annoyed: face([0.4, 0.56], { brow: -0.045, tilt: -0.44, beak: 0, crest: 0.1, wing: 0.75, nod: -0.05 }),
  listening: face(0.98, { brow: 0.025, skew: 0.08, crest: -0.14, wing: 0.24, roll: -0.13, nod: 0.03 }),
  celebrating: face(0, { beak: 0.1, crest: -0.26, wing: -0.6, nod: -0.12 }),
  laughing: face(0, { beak: 0.12, crest: -0.12, wing: -0.2, nod: -0.05 }),
};

/** A soft spring. It overshoots a little and comes to rest, the same way on a slow and on a fast computer. */
export class Spring {
  v = 0;
  x: number;
  to: number;
  private stiff: number;
  private damp: number;
  constructor(x: number, stiff: number, damp: number) {
    this.x = this.to = x;
    this.stiff = stiff;
    this.damp = damp;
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
  earth: { name: t("Earth", "পৃথিবী"), g: 9.81 },
  mars: { name: t("Mars", "মঙ্গল"), g: 3.71 },
  moon: { name: t("Moon", "চাঁদ"), g: 1.62 },
};
/** Phi stands one metre tall, as in the 3D laboratories, and leaves the ground at the same speed everywhere: its legs push equally hard. */
export const TALL = 1;
export const PUSH = 3;
/** The jump of the physics engine of the laboratory: a throw straight up. Height in metres, time in seconds. */
export function jumpOn(planet: Planet) {
  const run = runOf("projectile", { v: PUSH, angle: 90, g: PLANETS[planet].g });
  return { time: run.length, height: run.at(run.length / 2).y as number, at: (s: number) => run.at(s).y as number };
}

// ---------- Carried ----------
/**
 * Hanging from a finger. `hold` is the held point seen from the middle of the body (right, up), `angle` how far it is turned; everything in
 * its own heights. The weight pulls the body under the finger, the movement of the finger swings it, and the wings slow the swing.
 */
export function swing(angle: number, turn: number, hold: { x: number; y: number }, push: { x: number; y: number }, g: number, dt: number) {
  const n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n;
  const k = hold.x * hold.x + hold.y * hold.y + 0.07;
  for (let i = 0; i < n; i++) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const [rx, ry] = [-(hold.x * c - hold.y * s), -(hold.x * s + hold.y * c)];
    turn += ((rx * (-g - push.y) + ry * push.x) / k - turn * (2.4 + 2.2 * Math.min(1, Math.abs(angle)))) * h;
    angle += turn * h;
    if (Math.abs(angle) > 1.3) (angle = 1.3 * Math.sign(angle)), (turn *= -0.3);
  }
  return { angle, turn };
}
/** What it may do by itself. The small one in the corner only does the quiet ones. */
export const ALONE: { small: Act[]; big: Act[] } = { small: ["inspect", "reach", "peek"], big: ["inspect", "reach", "peek", "balance", "count", "sneeze", "turn", "look"] };

// ---------- What it says ----------
/** Short words for a touch. Two or three each, and most touches say nothing. The recorded voice has the English ones. */
export const SAYS = {
  hello: [t("Oh! Hello there.", "ওহ! হ্যালো।"), t("Hmm?", "হুম?"), t("Hey!", "এই যে!")],
  stroke: [t("Okay, that's nice.", "আহা, ভালো লাগছে।"), t("Don't stop. This is important research.", "থেমো না। এটা জরুরি গবেষণা।")],
  nose: [t("Boop!", "টুং!"), t("That was my beak.", "ওটা আমার ঠোঁট।")],
  cheek: [t("Hehe!", "হিহি!"), t("Hey!", "এই যে!")],
  feather: [t("Careful! That's my pencil.", "সাবধান! ওটা আমার পেন্সিল।"), t("Heyyy! That's my favourite feather!", "এইইই! ওটা আমার সবচেয়ে প্রিয় পালক!"), t("It tickles!", "সুড়সুড়ি লাগছে!"), t("Careful. I've got equations in there.", "সাবধান। ওর ভেতরে সমীকরণ আছে।"), t("My most important scientific instrument.", "আমার সবচেয়ে জরুরি বৈজ্ঞানিক যন্ত্র।")],
  tail: [t("You mean my tail?", "মানে আমার লেজটা?"), t("I was using that!", "ওটা তো আমার লাগছিল!")],
  wing: [t("Want to see me fly?", "আমার ওড়া দেখবে?"), t("Whoa!", "আরে!")],
  belly: [t("Okay, okay! You win!", "আচ্ছা আচ্ছা! তুমিই জিতলে!"), t("Hehe! Stop! No, don't stop.", "হিহি! থামো! না, থেমো না।")],
  hold: [t("What are you planning?", "কী মতলব তোমার?")],
  lift: [t("Where are we going?", "আমরা কোথায় যাচ্ছি?"), t("Excellent view from here.", "এখান থেকে দারুণ দেখা যায়।"), t("I can fly, you know.", "আমি কিন্তু উড়তে পারি।"), t("Are we conducting an experiment?", "আমরা কি কোনো পরীক্ষা করছি?")],
  high: [t("Higher!", "আরও উঁচুতে!")],
  land: [t("Gravity. Every time.", "মহাকর্ষ। প্রতিবারই।"), t("I should have predicted that.", "এটা আমার আগেই হিসাব করা উচিত ছিল।"), t("That was approximately as expected.", "মোটামুটি যেমন ভেবেছিলাম, তেমনই।"), t("Let's try that on the Moon.", "চলো, এটা চাঁদে করে দেখি।")],
  soft: [t("Soft landing. Thank you.", "নরম অবতরণ। ধন্যবাদ।")],
  doze: [t("Just resting my equations…", "সমীকরণগুলোকে একটু জিরোতে দিচ্ছি…")],
  wake: [t("Did we discover something?", "আমরা কি কিছু আবিষ্কার করলাম?"), t("I was dreaming about Saturn.", "শনি গ্রহের স্বপ্ন দেখছিলাম।"), t("Five more milliseconds.", "আর পাঁচ মিলিসেকেন্ড।"), t("Oh! You're back!", "ওহ! তুমি এসেছ!")],
  dodge: [t("You missed!", "লাগেনি!"), t("Too slow!", "ধরতে পারলে না!")],
  again: [t("Again?", "আবার?")],
  earth: [t("That was easy!", "এ তো সোজা!"), t("Pretty high!", "বেশ উঁচু!")],
  invite: [t("Want to see what happens on the Moon?", "চাঁদে কী হয়, দেখবে?")],
  moon: [t("Wait… why am I still up here?", "দাঁড়াও… আমি এখনও ওপরে কেন?")],
  /** While it goes up. */
  up: [t("Wheeee!", "হুইইই!")],
  mars: [t("Somewhere in between!", "মাঝামাঝি কোথাও!")],
  why: [t("I jumped just as hard. So… what changed?", "আমি একই জোরে লাফ দিয়েছি। তাহলে… বদলাল কী?"), t("Same jump. Different gravity. Can you work out why?", "একই লাফ, আলাদা মহাকর্ষ। কেন, বের করতে পারবে?")],
  spark: [t("Wait a second.", "এক সেকেন্ড।"), t("Is that a spark?", "ওটা কি একটা আলো?")],
  caught: [t("Got it!", "পেয়ে গেছি!"), t("Aha!", "ধরেছি!")],
  missed: [t("Almost!", "প্রায় হয়ে গিয়েছিল!"), t("It moved!", "ওটা সরে গেল!")],
  angle: [t("Pick the first angle.", "প্রথম কোণটা বেছে নাও।")],
  python: [t("Let's write some Python.", "চলো, একটু পাইথন লিখি।")],
  spin: [t("My coordinates!", "আমার স্থানাঙ্ক!")],
} satisfies Record<string, T[]>;
export type Say = keyof typeof SAYS;
/** The next words for this touch: never the same twice in a row. The first touch always gets words, later ones only sometimes. */
export function sayFor(key: Say, count: number): T | null {
  const list = SAYS[key];
  return count < list.length ? list[count] : count % 3 === 0 ? list[(list.length - 1 + count / 3) % list.length] : null;
}

// ---------- Calling it ----------
/** Other buttons ("Play with Phi") call the living one. False when it is not on this page, so that they can do what they did before. */
export const calling = {
  wanted: false,
  come: null as (() => void) | null,
  /** It could not be drawn in this browser, so the flat one plays. */
  broken: false,
  /** Phi's button had the focus, or should get it, while one button takes the place of another. */
  focus: false,
};
export const callPhi = () => (calling.come ? (calling.come(), true) : false);

/** "Can we calculate that?", asked after a jump. */
export const wantsCode = (text: string) => /calculat|work (it|that|this) out|python|\bcode\b|prove (it|that)|hisab|হিসাব|কোড|পাইথন/i.test(text);

// ---------- Touched again ----------
/** What a touch does the first, the second and every further time in a row. It gets less patient, and it never repeats one move. */
export const TOUCHED: Record<Part, Act[]> = {
  head: ["pat", "nudge", "huff"], nose: ["boop", "sneeze", "huff"], cheek: ["smile", "nudge", "huff"], feather: ["ruffle", "shield", "huff"],
  tail: ["turn", "guard", "huff"], wing: ["flutter", "reach", "huff"], belly: ["tickle", "nudge", "huff"], feet: ["tickle", "balance", "huff"],
};
/** The next one: after three touches in a row it starts again with the second, so two that follow each other always differ. */
export const reactionTo = (part: Part, times: number): Act => TOUCHED[part][times < 3 ? times : 1 + ((times - 1) % 2)];

// ---------- The words in the air ----------
/**
 * When the sentence about the long flight begins, in seconds after take-off: near the highest point, but early enough that it ends while Phi is
 * still in the air. The flight is never changed for the words. Null when the sentence does not fit into it.
 */
export function wordsAt(flight: number, long: number, before = 0.5): number | null {
  const last = flight - before - long;
  return last < 0.25 ? null : Math.min(flight * 0.4, last);
}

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
  // A tap on the forehead: eyes tight, back from the finger, and then it wants to know who that was.
  pat: { time: 1.6, at: (k) => ({ emotion: k < 0.3 ? "squint" : k < 0.52 ? "surprised" : k < 0.8 ? "curious" : "happy", squash: k < 0.09 ? 0.84 : during(k, 0.3, 0.38) ? 1.06 : 1, pitch: k < 0.26 ? -0.2 : 0, nod: k < 0.26 ? 0.18 : k < 0.5 ? -0.12 : 0, blink: k < 0.1 || during(k, 0.34, 0.4) || during(k, 0.44, 0.5) ? 1 : 0, wing: k < 0.22 ? -0.35 : 0, crest: during(k, 0.6, 0.68) ? { x: 0.7, z: 0 } : during(k, 0.68, 0.76) ? { x: -0.7, z: 0 } : undefined }) },
  // The second tap: it knows now, and gives a small push back.
  nudge: { time: 1.4, at: (k, side) => ({ emotion: k < 0.18 ? "squint" : "playful", pitch: during(k, 0.3, 0.46) ? 0.26 : k < 0.18 ? -0.1 : 0, nod: during(k, 0.3, 0.46) ? 0.24 : 0, tilt: k > 0.46 ? -side * 0.2 : 0, squash: during(k, 0.18, 0.3) ? 0.9 : during(k, 0.3, 0.42) ? 1.08 : 1, blink: k < 0.12 ? 1 : 0 }) },
  // After a stroke: the eyes open slowly, and it would like more.
  nuzzle: { time: 1.7, at: (k, side) => ({ emotion: k < 0.4 ? "relieved" : "happy", tilt: k < 0.55 ? -side * 0.22 : 0, roll: k < 0.45 ? -side * 0.07 : 0, squash: k < 0.4 ? 0.95 : 1, look: k > 0.45 ? { x: side * 0.6, y: 0.35 } : undefined }) },
  // The feather again: both wings go up around it, and it watches the hand.
  shield: { time: 2.1, at: (k, side) => ({ emotion: k < 0.16 ? "startled" : k < 0.8 ? "suspicious" : "playful", wing: during(k, 0.12, 0.72) ? -1.35 : 0, nod: during(k, 0.12, 0.72) ? 0.14 : 0, tilt: during(k, 0.12, 0.72) ? -side * 0.18 : 0, squash: during(k, 0.12, 0.2) ? 0.88 : 1, look: during(k, 0.3, 0.5) ? { x: side, y: 0.6 } : during(k, 0.5, 0.72) ? { x: -side, y: 0.6 } : { x: 0, y: 0.9 } }) },
  // The tail again: it turns the golden pencil away from the hand and holds a wing over it.
  guard: { time: 2.4, at: (k) => ({ emotion: k < 0.2 ? "startled" : k < 0.78 ? "suspicious" : "relieved", yaw: during(k, 0.1, 0.76) ? 0.75 : 0, turn: during(k, 0.22, 0.76) ? -0.75 : 0, look: k < 0.76 ? { x: -0.9, y: -0.35 } : undefined, wing: during(k, 0.12, 0.76) ? 0.5 : 0, squash: during(k, 0.1, 0.18) ? 0.88 : 1, roll: during(k, 0.12, 0.76) ? -0.07 : 0 }) },
  // Enough, for a moment: it turns its back a little, stamps, and cannot help looking whether you are still there.
  huff: { time: 2.6, at: (k, side) => ({ emotion: k < 0.7 ? "annoyed" : "playful", yaw: k < 0.6 ? -side * 0.6 : 0, turn: k < 0.42 ? -side * 0.25 : during(k, 0.42, 0.6) ? side * 0.55 : 0, look: k < 0.42 ? { x: -side, y: 0.35 } : during(k, 0.42, 0.68) ? { x: side, y: 0 } : undefined, squash: during(k, 0.05, 0.14) ? 1.12 : during(k, 0.2, 0.26) || during(k, 0.32, 0.38) ? 0.9 : 1, blink: during(k, 0.06, 0.2) ? 1 : 0, wing: k < 0.6 ? 0.3 : 0 }) },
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
  soft: { time: 1.3, at: (k) => ({ emotion: k < 0.6 ? "relieved" : "happy", nod: k < 0.4 ? 0.12 : 0 }) },
  // By itself, when nobody touches it. Short and silent.
  inspect: { time: 2.8, at: (k) => ({ emotion: k < 0.75 ? "suspicious" : "happy", look: { x: k < 0.4 ? -0.6 : 0.2, y: 1 }, nod: -0.14, crest: during(k, 0.35, 0.42) ? { x: 0.6, z: 0.4 } : during(k, 0.55, 0.62) ? { x: -0.5, z: 0.4 } : undefined }) },
  reach: { time: 1.9, at: (k) => ({ emotion: during(k, 0.15, 0.7) ? "relieved" : "neutral", arm: during(k, 0.1, 0.72) ? -1.35 : 0, roll: during(k, 0.1, 0.72) ? -0.12 : 0, tilt: during(k, 0.2, 0.7) ? 0.14 : 0 }) },
  sneeze: { time: 2, at: (k) => ({ emotion: k < 0.5 ? "sleepy" : k < 0.62 ? "startled" : "embarrassed", crest: k < 0.42 ? { x: 0.25, z: 1.1 } : undefined, nod: k < 0.5 ? -0.2 : k < 0.6 ? 0.4 : 0, squash: during(k, 0.5, 0.58) ? 0.84 : 1, blink: during(k, 0.46, 0.6) ? 1 : 0, wing: during(k, 0.5, 0.62) ? -0.8 : 0 }) },
  peek: { time: 2.2, at: (k) => ({ emotion: k < 0.7 ? "curious" : "happy", pitch: during(k, 0.08, 0.7) ? 0.24 : 0, tilt: during(k, 0.2, 0.7) ? 0.24 : 0, look: { x: 0, y: 0.05 }, blink: during(k, 0.44, 0.5) ? 1 : 0 }) },
  count: { time: 2.8, at: (k) => ({ emotion: k < 0.8 ? "thinking" : "proud", arm: during(k, 0.1, 0.22) || during(k, 0.5, 0.62) ? -0.9 : 0, wing: during(k, 0.3, 0.42) ? -0.7 : 0, nod: during(k, 0.1, 0.22) || during(k, 0.3, 0.42) || during(k, 0.5, 0.62) ? 0.12 : 0, look: { x: k < 0.3 ? -0.8 : k < 0.5 ? 0.8 : -0.8, y: -0.3 } }) },
  point: { time: 2, at: (k) => ({ emotion: k < 0.8 ? "excited" : "happy", arm: k < 0.85 ? -1.5 : 0, turn: -0.35, tilt: -0.12, look: { x: k > 0.35 && k < 0.6 ? 0 : -1, y: k > 0.35 && k < 0.6 ? 0 : -0.5 } }) },
  yawn: { time: 2.4, at: (k) => ({ emotion: "sleepy", beak: during(k, 0.15, 0.6) ? 0.17 : 0, nod: during(k, 0.1, 0.62) ? -0.26 : 0.1, wing: during(k, 0.2, 0.6) ? -0.7 : 0, squash: during(k, 0.15, 0.6) ? 1.06 : 0.95, blink: during(k, 0.2, 0.6) ? 1 : 0 }) },
  // One eye, a shake of the feather, and then awake.
  wake: { time: 2.4, at: (k) => ({ emotion: k < 0.4 ? "sleepy" : k < 0.65 ? "surprised" : "curious", blink: during(k, 0.3, 0.36) || during(k, 0.44, 0.5) ? 1 : 0, squash: k < 0.35 ? 0.9 : during(k, 0.42, 0.52) ? 1.1 : 1, crest: during(k, 0.5, 0.58) ? { x: 0.8, z: 0 } : during(k, 0.58, 0.66) ? { x: -0.8, z: 0 } : undefined }) },
  shake: { time: 1.6, at: (k) => ({ emotion: k < 0.7 ? "confused" : "embarrassed", roll: 0.36 * wave(k, 3), tilt: -0.3 * wave(k, 2.5), look: { x: Math.sin(k * 22) * (1 - k), y: Math.cos(k * 22) * (1 - k) } }) },
  dance: { time: 4.2, at: (k) => ({ emotion: k > 0.85 ? "proud" : "happy", roll: 0.3 * Math.sin(k * Math.PI * 8), tilt: -0.22 * Math.sin(k * Math.PI * 8 - 0.7), wing: Math.sin(k * Math.PI * 8) > 0 ? -0.9 : 0, squash: 1 - 0.09 * Math.abs(Math.sin(k * Math.PI * 8)), yaw: during(k, 0.5, 0.75) ? 0.6 * Math.sin(k * Math.PI * 16) : 0 }) },
  land: { time: 1.6, at: (k) => ({ emotion: k < 0.3 ? "startled" : k < 0.75 ? "embarrassed" : "relieved", blink: k < 0.12 ? 1 : 0, wing: k < 0.25 ? -0.7 : 0, nod: k < 0.16 ? 0.22 : 0 }) },
  look: { time: 2, at: (k) => ({ emotion: "thinking", look: { x: 0.2, y: 1 }, wing: k > 0.2 && k < 0.8 ? -0.6 : 0, nod: -0.12 }) },
  cheer: { time: 1.6, at: (k) => ({ emotion: k < 0.7 ? "excited" : "proud", flap: during(k, 0.1, 0.6) ? 0.8 : 0, roll: 0.1 * wave(k, 3) }) },
  miss: { time: 1.5, at: (k) => ({ emotion: k < 0.35 ? "surprised" : "confused", tilt: k > 0.35 ? 0.16 : 0 }) },
};
