import { brakeRun, REACTION, type BrakeRun } from "../labs/brake.ts";
import { t, type T } from "../phi/words.ts";
import { NAIVE, ROAD, type Road } from "./stop.ts";

/**
 * What Phi may do beside the braking film. A sentence, a rule or a language model can only propose one of these actions.
 * check() refuses everything that is not on the list or outside its limits, and run() lets the braking engine calculate all numbers.
 */
export const QUANTITIES = ["speed", "deceleration", "reaction", "distance", "decision"] as const;
export type Quantity = (typeof QUANTITIES)[number];
export type Change = { value: number } | { times: number } | { add: number };
export type Propose =
  | { do: "compare"; set: Partial<Record<Quantity, Change>> }
  | { do: "divide_triangle"; parts?: number }
  /** The equation of the braking distance and its graph, with the numbers of the experiment on the screen. */
  | { do: "show_maths" }
  | { do: "replay_scene"; from: number; to: number }
  | { do: "try_it" }
  /** Back to the drive of the film. */
  | { do: "reset" };
/** One drive: the road, when the driver decides, and how long the driver needs. SI units. */
export interface Setup {
  road: Road;
  wait: number;
  reaction: number;
}
/** Two drives that differ in what the learner has changed so far. The next question builds on it. */
export interface Experiment {
  film: Setup;
  other: Setup;
  changed: Quantity[];
}
export type Action =
  | ({ do: "compare" } & Experiment)
  | { do: "show_maths" }
  | { do: "divide_triangle"; parts: number }
  | { do: "replay_scene"; from: number; to: number }
  | { do: "try_it" }
  | { do: "reset" };
export type Checked = { ok: true; action: Action } | { ok: false; why: T };

export const LIMITS: Record<Quantity, { min: number; max: number; unit: string; name: T }> = {
  speed: { min: 1, max: 60, unit: "m/s", name: t("the speed", "বেগ") },
  deceleration: { min: 1, max: 12, unit: "m/s²", name: t("the braking", "ব্রেকের জোর") },
  reaction: { min: 0, max: 3, unit: "s", name: t("the reaction time", "প্রতিক্রিয়ার সময়") },
  distance: { min: 10, max: 300, unit: "m", name: t("the distance to the wall", "দেয়াল পর্যন্ত দূরত্ব") },
  decision: { min: 0, max: 5, unit: "s", name: t("the moment of the decision", "সিদ্ধান্তের মুহূর্ত") },
};
export const PARTS = { min: 1, max: 50 };
/** From here on the film subtracts the reaction, and its driver decides at 1.05 s. Before that at 1.75 s. */
export const REPAIRED_AT = 70.784;

const n = (x: number, places = 1) => String(Number(x.toFixed(places)));
export const real = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
export const plain = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
export const only = (x: Record<string, unknown>, names: readonly string[]) => Object.keys(x).every((k) => names.includes(k));
const NO = (why: T): Checked => ({ ok: false, why });
const UNKNOWN = t("I cannot do that beside this film. I can change the speed, the brakes, the reaction, the road or the moment of the decision.", "এই ভিডিওর পাশে আমি সেটা করতে পারি না। আমি বেগ, ব্রেক, প্রতিক্রিয়ার সময়, রাস্তা বা সিদ্ধান্তের মুহূর্ত বদলাতে পারি।");

/** The new number that a change asks for, or null when it is not exactly one number. "Twice" counts from `was`, `add` from the number on the screen. */
export function resolve(c: unknown, was: number, now: number): number | null {
  if (!plain(c) || Object.keys(c).length !== 1) return null;
  const next = real(c.value) ? c.value : real(c.times) ? was * c.times : real(c.add) ? now + c.add : NaN;
  return real(next) ? next : null;
}

const read = (s: Setup): Record<Quantity, number> => ({ speed: s.road.v, deceleration: s.road.a, reaction: s.reaction, distance: s.road.D, decision: s.wait });
const write = (q: Record<Quantity, number>): Setup => ({ road: { v: q.speed, D: q.distance, a: q.deceleration }, wait: q.decision, reaction: q.reaction });
/**
 * The drive that the film shows at this second. With another speed both drivers decide at the start:
 * otherwise a fast car would reach the wall before anybody brakes, and nothing could be compared.
 */
export const filmSetup = (at: number, changed: Quantity[]): Setup => ({ road: ROAD, wait: changed.includes("speed") && !changed.includes("decision") ? 0 : at < REPAIRED_AT ? NAIVE : NAIVE - REACTION, reaction: REACTION });

/**
 * `now` is the experiment that is on the screen. What it changed stays changed. "Twice" always means twice the film's own number,
 * so "and three times?" is three times the film. `add` counts on from the present number.
 */
export function check(x: unknown, { at, length, now: before }: { at: number; length: number; now?: Experiment | null }): Checked {
  if (!plain(x)) return NO(UNKNOWN);
  if (x.do === "try_it" || x.do === "show_maths" || x.do === "reset") return only(x, ["do"]) ? { ok: true, action: { do: x.do } } : NO(UNKNOWN);
  if (x.do === "divide_triangle") {
    const parts = x.parts ?? 5;
    if (!only(x, ["do", "parts"]) || !real(parts) || !Number.isInteger(parts)) return NO(UNKNOWN);
    if (parts < PARTS.min || parts > PARTS.max) return NO(t(`I can cut the triangle into ${PARTS.min} to ${PARTS.max} pieces.`, `আমি ত্রিভুজটাকে ${PARTS.min} থেকে ${PARTS.max} টুকরো করতে পারি।`));
    return { ok: true, action: { do: "divide_triangle", parts } };
  }
  if (x.do === "replay_scene") {
    if (!only(x, ["do", "from", "to"]) || !real(x.from) || !real(x.to) || x.from < 0 || x.to > length + 1 || x.to <= x.from) return NO(t("I do not find that scene in this film.", "এই ভিডিওতে ওই দৃশ্যটা পাচ্ছি না।"));
    return { ok: true, action: { do: "replay_scene", from: x.from, to: x.to } };
  }
  if (x.do !== "compare" || !only(x, ["do", "set"]) || !plain(x.set) || !only(x.set, QUANTITIES)) return NO(UNKNOWN);
  const set = x.set;
  const asked = QUANTITIES.filter((q) => set[q] !== undefined);
  if (!asked.length) return NO(UNKNOWN);
  const all = QUANTITIES.filter((q) => asked.includes(q) || before?.changed.includes(q));
  const film = filmSetup(at, all);
  const was = read(film);
  // An experiment may have been started in another scene. Its own decisions stay, but a new speed moves both of them to the start.
  const now = { ...was };
  for (const q of before?.changed ?? []) now[q] = read(before!.other)[q];
  for (const q of asked) {
    const next = resolve(set[q], was[q], now[q]);
    if (next === null) return NO(UNKNOWN);
    const { min, max, unit, name } = LIMITS[q];
    if (next < min - 1e-9 || next > max + 1e-9) return NO(t(`For ${name.en} this experiment goes from ${min} to ${max} ${unit}. You asked for ${n(next, 2)}.`, `${name.bn}: এই পরীক্ষায় ${min} থেকে ${max} ${unit} পর্যন্ত চলে। তুমি চেয়েছ ${n(next, 2)}।`));
    now[q] = Math.min(max, Math.max(min, next));
  }
  const changed = all.filter((q) => Math.abs(now[q] - was[q]) > 1e-6);
  const same = before && QUANTITIES.every((q) => Math.abs(read(before.other)[q] - now[q]) < 1e-6);
  if (same) return NO(t("That is the experiment you see now. Which number shall I change next?", "এই পরীক্ষাটাই এখন দেখছ। এরপর কোন সংখ্যাটা বদলাব?"));
  if (!changed.length) return NO(t("That is exactly what the film already shows. Which other number would you like to try?", "ভিডিওতে ঠিক এটাই দেখানো হচ্ছে। অন্য কোন সংখ্যাটা চেষ্টা করতে চাও?"));
  // The road belongs to both cars. Only when nothing else differs do two roads stand side by side.
  if (changed.length > 1 && changed.includes("distance")) film.road = { ...film.road, D: now.distance };
  return { ok: true, action: { do: "compare", film, other: write(now), changed } };
}

/* What the engine says about both drives */
export interface Side {
  setup: Setup;
  run: BrakeRun;
  /** Metres: before the decision, while reacting, and while braking on a road without a wall. */
  wait: number;
  react: number;
  brake: number;
  total: number;
  /** Seconds from the first grip of the brakes to a stand, on a road without a wall. */
  takes: number;
}
export const sideOf = (setup: Setup): Side => {
  const { road, wait, reaction } = setup;
  const run = brakeRun({ ...road, wait, reaction });
  const free = brakeRun({ ...road, D: 1e6, wait, reaction });
  const [decided, bitten] = [free.at(free.wait).x, free.at(free.bite).x];
  return { setup, run, wait: decided, react: bitten - decided, brake: free.stop - bitten, total: free.stop, takes: free.length - free.bite };
};
export interface Choice {
  id: string;
  text: T;
  right: boolean;
  says: T;
}
export interface Quest {
  ask: T;
  choices: Choice[];
}
export interface Compared {
  film: Side;
  other: Side;
  title: T;
  quests: Quest[];
}
export const ends = ({ run }: Side): T =>
  run.touch ? t(`hits the wall at ${n(run.touch.v * 3.6)} km/h`, `${n(run.touch.v * 3.6)} km/h বেগে দেয়ালে লাগে`)
    : run.over > -0.05 ? t("stops right at the wall", "ঠিক দেয়ালের সামনে থামে")
    : t(`stops ${n(-run.over)} m before the wall`, `দেয়ালের ${n(-run.over)} m আগে থামে`);

function titleOf(film: Setup, other: Setup, changed: Quantity[]): T {
  const all = changed.map((q) => nameOf(film, other, q));
  return t(all.map((x) => x.en).join(", "), all.map((x) => x.bn).join(", "));
}
function nameOf(film: Setup, other: Setup, q: Quantity): T {
  const [a, b] = [read(film)[q], read(other)[q]];
  const k = a > 0 ? b / a : 0;
  if (Math.abs(k - 2) < 1e-6 && q === "speed") return t("Twice the speed", "দ্বিগুণ বেগ");
  if (Math.abs(k - 0.5) < 1e-6 && q === "speed") return t("Half the speed", "অর্ধেক বেগ");
  if (Math.abs(k - 0.5) < 1e-6 && q === "deceleration") return t("Half the braking", "অর্ধেক ব্রেক");
  return q === "speed" ? t(`${n(b * 3.6)} km/h`, `${n(b * 3.6)} km/h`)
    : q === "deceleration" ? t(`Braking at ${n(b)} m/s²`, `ব্রেক ${n(b)} m/s²`)
    : q === "reaction" ? t(`${n(b, 2)} s to react`, `প্রতিক্রিয়া ${n(b, 2)} s`)
    : q === "distance" ? t(`${n(b)} m of road`, `${n(b)} m রাস্তা`)
    : t(`Decides at ${n(b, 2)} s`, `${n(b, 2)} s এ সিদ্ধান্ত`);
}
const choice = (id: string, text: T, right: boolean, says: T): Choice => ({ id, text, right, says });

/** The questions back. Which choice is right is calculated from the same two drives, never written down. */
function questsOf(film: Side, other: Side, changed: Quantity[]): Quest[] {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  // Speed and road: does twice the road make up for twice the speed?
  if (changed.length === 2 && changed.includes("speed") && changed.includes("distance")) {
    const k = other.setup.road.v / film.setup.road.v;
    const [whole, brake] = [other.total / film.total, other.brake / film.brake];
    const facts = t(`Reacting: ${n(film.react)} m and ${n(other.react)} m, ${n(other.react / film.react, 2)} times. Braking: ${n(film.brake)} m and ${n(other.brake)} m, ${n(brake, 2)} times.`, `প্রতিক্রিয়া: ${n(film.react)} m আর ${n(other.react)} m, ${n(other.react / film.react, 2)} গুণ। ব্রেক: ${n(film.brake)} m আর ${n(other.brake)} m, ${n(brake, 2)} গুণ।`);
    return [{ ask: t(`The speed is ${n(k, 2)} times as high, and this car needs ${n(whole, 2)} times the road. Which part grows with the square of the speed?`, `বেগ ${n(k, 2)} গুণ, আর এই গাড়ির রাস্তা লাগে ${n(whole, 2)} গুণ। কোন অংশটা বেগের বর্গের সাথে বাড়ে?`), choices: [
      choice("react", t("The part while reacting", "প্রতিক্রিয়ার অংশ"), same(other.react / film.react, k * k), facts),
      choice("brake", t("The part while braking", "ব্রেকের অংশ"), same(brake, k * k), facts),
      choice("both", t("Both parts", "দুটো অংশই"), same(whole, k * k), facts),
    ] }];
  }
  if (changed.length === 1 && changed[0] === "speed") {
    const k = other.setup.road.v / film.setup.road.v;
    const [time, brake] = [other.takes / film.takes, other.brake / film.brake];
    const next = same(k, 3) ? 4 : 3;
    const far = sideOf({ ...film.setup, road: { ...film.setup.road, v: film.setup.road.v * next } }).brake / film.brake;
    return [
      { ask: t(`The speed is ${n(k, 2)} times as high, but the braking part is ${n(brake, 2)} times as long. Why?`, `বেগ ${n(k, 2)} গুণ, কিন্তু ব্রেকের অংশটা ${n(brake, 2)} গুণ লম্বা। কেন?`), choices: [
        choice("both", t("Another time to stop, and another average speed: both count", "থামার সময় আর গড় বেগ, দুটোই বদলায়"), same(time * k, brake), t(`Yes. It brakes for ${n(other.takes, 2)} s in place of ${n(film.takes, 2)} s, and its average speed is ${n(k, 2)} times as high too. ${n(time, 2)} · ${n(k, 2)} = ${n(brake, 2)}.`, `হ্যাঁ। ব্রেক চলে ${n(film.takes, 2)} s এর বদলে ${n(other.takes, 2)} s, আর গড় বেগও ${n(k, 2)} গুণ। ${n(time, 2)} · ${n(k, 2)} = ${n(brake, 2)}।`)),
        choice("grip", t("The brakes hold less well at another speed", "অন্য বেগে ব্রেক কম ধরে"), !same(other.setup.road.a, film.setup.road.a), t(`Both cars lose ${n(film.setup.road.a)} m/s every second here. Compare how long they brake, and how fast they are meanwhile.`, `এখানে দুটো গাড়িই প্রতি সেকেন্ডে ${n(film.setup.road.a)} m/s বেগ হারায়। কতক্ষণ ব্রেক চলে আর তখন কত জোরে চলে, সেটা তুলনা করো।`)),
        choice("driver", t("The driver reacts more slowly", "চালক দেরিতে প্রতিক্রিয়া করে"), !same(other.setup.reaction, film.setup.reaction), t(`Both drivers need ${n(film.setup.reaction, 2)} s. That is the yellow part. The question is about the red one.`, `দুজন চালকেরই ${n(film.setup.reaction, 2)} s লাগে। সেটা হলুদ অংশ। প্রশ্নটা লাল অংশ নিয়ে।`)),
      ] },
      { ask: t(`Now without a picture: ${next} times the speed of the film. How many times as long is the braking part?`, `এবার ছবি ছাড়া: ভিডিওর ${next} গুণ বেগ। ব্রেকের অংশটা কত গুণ লম্বা?`), choices: [next, 2 * next, next * next].map((x) => choice(String(x), t(`${x} times`, `${x} গুণ`), same(x, far), same(x, far) ? t(`Yes: ${next} · ${next} = ${n(far)}. The speed counts twice.`, `হ্যাঁ: ${next} · ${next} = ${n(far)}। বেগ দুবার গোনা হয়।`) : x === next ? t("That is only the longer time. The car is also faster during that time.", "এটা শুধু বেশি সময়ের হিসাব। ওই সময়ে গাড়ি বেশি জোরেও চলে।") : t(`${next} times the time and ${next} times the average speed. Do you add them or multiply them?`, `${next} গুণ সময় আর ${next} গুণ গড় বেগ। যোগ করবে, না গুণ?`))) },
    ];
  }
  if (changed.length === 1 && changed[0] === "decision") {
    const each = film.setup.road.v * 0.1;
    return [{ ask: t("How much road does the driver use up with every 0.1 s of waiting?", "প্রতি 0.1 s অপেক্ষায় কতটা রাস্তা চলে যায়?"), choices: [each / 10, each, each * 10].map((x) => choice(n(x, 2), t(`${n(x, 2)} m`, `${n(x, 2)} m`), same(x, each), same(x, each) ? t(`Yes: ${n(film.setup.road.v)} m/s · 0.1 s = ${n(each)} m.`, `হ্যাঁ: ${n(film.setup.road.v)} m/s · 0.1 s = ${n(each)} m।`) : t(`In a whole second the car drives ${n(film.setup.road.v)} m. And in a tenth of it?`, `পুরো এক সেকেন্ডে গাড়ি ${n(film.setup.road.v)} m যায়। আর তার দশ ভাগের এক ভাগে?`))) }];
  }
  // Which part of the way has changed? The engine knows.
  const parts = [
    { id: "react", name: t("The part while reacting", "প্রতিক্রিয়ার অংশ"), by: Math.abs(other.react - film.react) },
    { id: "brake", name: t("The part while braking", "ব্রেকের অংশ"), by: Math.abs(other.brake - film.brake) },
  ];
  const most = Math.max(...parts.map((p) => p.by));
  const none = most < 1e-6;
  const facts = t(`Reacting: ${n(film.react)} m and ${n(other.react)} m. Braking: ${n(film.brake)} m and ${n(other.brake)} m.`, `প্রতিক্রিয়া: ${n(film.react)} m আর ${n(other.react)} m। ব্রেক: ${n(film.brake)} m আর ${n(other.brake)} m।`);
  return [{ ask: t("Which part of the way did your change make different the most?", "তোমার বদলে পথের কোন অংশটা সবচেয়ে বেশি বদলাল?"), choices: [
    ...parts.map((p) => choice(p.id, p.name, !none && p.by === most, facts)),
    choice("none", t("Neither of them", "কোনোটাই না"), none, facts),
  ] }];
}
export function compare(action: Experiment): Compared {
  const [film, other] = [sideOf(action.film), sideOf(action.other)];
  return { film, other, title: titleOf(action.film, action.other, action.changed), quests: questsOf(film, other, action.changed) };
}

/* The triangle in rectangles */
export interface Slice {
  from: number;
  to: number;
  /** The speed at the beginning of the slice. The rectangle keeps it until the end, so it is always a little too large. */
  v: number;
  metres: number;
}
export function slices(parts: number, { v, a }: { v: number; a: number } = ROAD): { slices: Slice[]; sum: number; exact: number; takes: number } {
  const run = brakeRun({ v, a, D: 1e6, wait: 0, reaction: 0 });
  const wide = run.length / parts;
  const list = Array.from({ length: parts }, (_, i) => {
    const speed = run.at(i * wide).vx;
    return { from: i * wide, to: (i + 1) * wide, v: speed, metres: speed * wide };
  });
  return { slices: list, sum: list.reduce((s, x) => s + x.metres, 0), exact: run.stop, takes: run.length };
}
