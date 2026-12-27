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
  /** One step back: the experiment before this one, or the film. */
  | { do: "undo" }
  /** Both drives again from the start. */
  | { do: "compare_original" }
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
  | { do: "undo" }
  | { do: "compare_original" }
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

export const read = (s: Setup): Record<Quantity, number> => ({ speed: s.road.v, deceleration: s.road.a, reaction: s.reaction, distance: s.road.D, decision: s.wait });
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
  if (x.do === "undo" || x.do === "compare_original") {
    if (!only(x, ["do"])) return NO(UNKNOWN);
    if (!before) return NO(t("Nothing is changed yet. This is the drive of the film.", "এখনো কিছু বদলানো হয়নি। এটা ভিডিওর গাড়িই।"));
    return { ok: true, action: { do: x.do } };
  }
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
  /** Why it fits, or which idea leads astray. Never "yes" or "no": the page draws the verdict from `right` alone. */
  says: T;
  /** The quantity that decides it, in both runs. */
  show?: { name: T; before: number; now: number; unit: string }[];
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
type Show = NonNullable<Choice["show"]>;
const choice = (id: string, text: T, right: boolean, says: T, show?: Show): Choice => ({ id, text, right, says, ...(show ? { show } : {}) });

/** The questions back. Which choice is right is calculated from the same two drives, never written down, and so are all numbers in the replies. */
function questsOf(film: Side, other: Side, changed: Quantity[]): Quest[] {
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-6;
  const reacting: Show[number] = { name: t("Road while reacting", "প্রতিক্রিয়ার রাস্তা"), before: film.react, now: other.react, unit: "m" };
  const braking: Show[number] = { name: t("Road while braking", "ব্রেকের রাস্তা"), before: film.brake, now: other.brake, unit: "m" };
  const seconds: Show[number] = { name: t("Time with the brakes on", "ব্রেক চলার সময়"), before: film.takes, now: other.takes, unit: "s" };
  const average: Show[number] = { name: t("Average speed while braking", "ব্রেকের সময় গড় বেগ"), before: film.setup.road.v / 2, now: other.setup.road.v / 2, unit: "m/s" };
  // Speed and road: does twice the road make up for twice the speed?
  if (changed.length === 2 && changed.includes("speed") && changed.includes("distance")) {
    const k = other.setup.road.v / film.setup.road.v;
    const [whole, react, brake] = [other.total / film.total, other.react / film.react, other.brake / film.brake];
    return [{ ask: t(`The speed is ${n(k, 2)} times as high, and this car needs ${n(whole, 2)} times the road. Which part grows with the square of the speed?`, `বেগ ${n(k, 2)} গুণ, আর এই গাড়ির রাস্তা লাগে ${n(whole, 2)} গুণ। কোন অংশটা বেগের বর্গের সাথে বাড়ে?`), choices: [
      choice("react", t("The part while reacting", "প্রতিক্রিয়ার অংশ"), same(react, k * k), t(`This part follows the speed only once: ${n(other.react)} m in place of ${n(film.react)} m, ${n(react, 2)} times. The reaction takes ${n(film.setup.reaction, 2)} s in both cars.`, `এই অংশে বেগ একবারই গোনা হয়: ${n(film.react)} m এর বদলে ${n(other.react)} m, ${n(react, 2)} গুণ। দুই গাড়িতেই প্রতিক্রিয়ায় ${n(film.setup.reaction, 2)} s লাগে।`), [reacting]),
      choice("brake", t("The part while braking", "ব্রেকের অংশ"), same(brake, k * k), t(`The speed counts twice here: ${n(k, 2)} · ${n(k, 2)} = ${n(brake, 2)}, so ${n(other.brake)} m in place of ${n(film.brake)} m.`, `এখানে বেগ দুবার গোনা হয়: ${n(k, 2)} · ${n(k, 2)} = ${n(brake, 2)}, তাই ${n(film.brake)} m এর বদলে ${n(other.brake)} m।`), [reacting, braking]),
      choice("both", t("Both parts", "দুটো অংশই"), same(whole, k * k), t(`Both parts change, but not by the same factor: reacting ${n(react, 2)} times, braking ${n(brake, 2)} times. Only one of these is ${n(k, 2)} · ${n(k, 2)}.`, `দুটো অংশই বদলায়, কিন্তু সমান গুণে নয়: প্রতিক্রিয়া ${n(react, 2)} গুণ, ব্রেক ${n(brake, 2)} গুণ। এদের একটাই ${n(k, 2)} · ${n(k, 2)}।`), [reacting, braking]),
    ] }];
  }
  if (changed.length === 1 && changed[0] === "speed") {
    const k = other.setup.road.v / film.setup.road.v;
    const [time, brake] = [other.takes / film.takes, other.brake / film.brake];
    const next = same(k, 3) ? 4 : 3;
    const far = sideOf({ ...film.setup, road: { ...film.setup.road, v: film.setup.road.v * next } }).brake / film.brake;
    return [
      { ask: t(`The speed is ${n(k, 2)} times as high, but the braking part is ${n(brake, 2)} times as long. Why?`, `বেগ ${n(k, 2)} গুণ, কিন্তু ব্রেকের অংশটা ${n(brake, 2)} গুণ লম্বা। কেন?`), choices: [
        choice("both", t("Another time to stop, and another average speed: both count", "থামার সময় আর গড় বেগ, দুটোই বদলায়"), same(time * k, brake), t(`It brakes for ${n(other.takes, 2)} s in place of ${n(film.takes, 2)} s, and its average speed is ${n(k, 2)} times as high too. ${n(time, 2)} · ${n(k, 2)} = ${n(brake, 2)}.`, `ব্রেক চলে ${n(film.takes, 2)} s এর বদলে ${n(other.takes, 2)} s, আর গড় বেগও ${n(k, 2)} গুণ। ${n(time, 2)} · ${n(k, 2)} = ${n(brake, 2)}।`), [seconds, average]),
        choice("grip", t("The brakes hold less well at another speed", "অন্য বেগে ব্রেক কম ধরে"), !same(other.setup.road.a, film.setup.road.a), t(`The brakes are equally strong: both cars lose ${n(film.setup.road.a)} m/s every second. Compare how long they brake, and how fast they are meanwhile.`, `ব্রেকের জোর সমান: দুটো গাড়িই প্রতি সেকেন্ডে ${n(film.setup.road.a)} m/s বেগ হারায়। কতক্ষণ ব্রেক চলে আর তখন কত জোরে চলে, সেটা তুলনা করো।`), [{ name: t("Speed lost in every second", "প্রতি সেকেন্ডে হারানো বেগ"), before: film.setup.road.a, now: other.setup.road.a, unit: "m/s" }, seconds, average]),
        choice("driver", t("The driver reacts more slowly", "চালক দেরিতে প্রতিক্রিয়া করে"), !same(other.setup.reaction, film.setup.reaction), t(`The driver’s reaction time stays the same, ${n(film.setup.reaction, 2)} s. But the car brakes for ${n(time, 2)} times as long, and at ${n(k, 2)} times the average speed. Together these make the braking part ${n(brake, 2)} times as long.`, `চালকের প্রতিক্রিয়ার সময় একই থাকে, ${n(film.setup.reaction, 2)} s। কিন্তু ব্রেক চলে ${n(time, 2)} গুণ সময়, আর তখন গড় বেগ ${n(k, 2)} গুণ। দুটো মিলে ব্রেকের অংশটা ${n(brake, 2)} গুণ লম্বা হয়।`), [{ name: t("Reaction time", "প্রতিক্রিয়ার সময়"), before: film.setup.reaction, now: other.setup.reaction, unit: "s" }, seconds, average]),
      ] },
      { ask: t(`Now without a picture: ${next} times the speed of the film. How many times as long is the braking part?`, `এবার ছবি ছাড়া: ভিডিওর ${next} গুণ বেগ। ব্রেকের অংশটা কত গুণ লম্বা?`), choices: [next, 2 * next, next * next].map((x) => choice(String(x), t(`${x} times`, `${x} গুণ`), same(x, far), same(x, far) ? t(`${next} · ${next} = ${n(far)}. The speed counts twice.`, `${next} · ${next} = ${n(far)}। বেগ দুবার গোনা হয়।`) : x === next ? t("That is only the longer time. The car is also faster during that time.", "এটা শুধু বেশি সময়ের হিসাব। ওই সময়ে গাড়ি বেশি জোরেও চলে।") : t(`${x} is ${next} + ${next}. But ${next} times the time at ${next} times the average speed: do these add, or multiply?`, `${x} মানে ${next} + ${next}। কিন্তু ${next} গুণ সময় ধরে ${next} গুণ গড় বেগ: এগুলো যোগ হয়, না গুণ?`))) },
    ];
  }
  if (changed.length === 1 && changed[0] === "decision") {
    const each = film.setup.road.v * 0.1;
    const v = n(film.setup.road.v);
    return [{ ask: t("How much road does the driver use up with every 0.1 s of waiting?", "প্রতি 0.1 s অপেক্ষায় কতটা রাস্তা চলে যায়?"), choices: [each / 10, each, each * 10].map((x) => choice(n(x, 2), t(`${n(x, 2)} m`, `${n(x, 2)} m`), same(x, each), same(x, each) ? t(`${v} m/s · 0.1 s = ${n(each)} m.`, `${v} m/s · 0.1 s = ${n(each)} m।`)
      : x > each ? t(`At ${v} m/s that takes a whole second. And a tenth of a second?`, `${v} m/s বেগে এতটা যেতে পুরো এক সেকেন্ড লাগে। আর এক সেকেন্ডের দশ ভাগের এক ভাগে?`)
      : t(`At ${v} m/s that takes only ${n(x / film.setup.road.v, 2)} s. The wait is ten times as long.`, `${v} m/s বেগে এতটা যেতে মাত্র ${n(x / film.setup.road.v, 2)} s লাগে। অপেক্ষাটা তার দশ গুণ।`))) }];
  }
  // Which part of the way has changed? The engine knows.
  const by = { react: Math.abs(other.react - film.react), brake: Math.abs(other.brake - film.brake) };
  const most = Math.max(by.react, by.brake);
  const none = most < 1e-6;
  const part = (id: "react" | "brake", name: T, one: Show[number]) => {
    const [d, right] = [by[id], !none && same(by[id], most)];
    const length = t(`${n(one.before)} m before, ${n(one.now)} m now`, `আগে ${n(one.before)} m, এখন ${n(one.now)} m`);
    return choice(id, name, right, right ? t(`It changes by ${n(d)} m, more than the other part: ${length.en}.`, `এটা ${n(d)} m বদলায়, অন্য অংশের চেয়ে বেশি: ${length.bn}।`)
      : d < 1e-6 ? t(`This part stays as it was: ${length.en}. Your change does not reach it.`, `এই অংশ আগের মতোই থাকে: ${length.bn}। তোমার বদল এখানে পৌঁছায় না।`)
      : t(`It changes by only ${n(d)} m: ${length.en}. The other part changes more.`, `এটা মাত্র ${n(d)} m বদলায়: ${length.bn}। অন্য অংশটা বেশি বদলায়।`), [reacting, braking]);
  };
  return [{ ask: t("Which part of the way did your change make different the most?", "তোমার বদলে পথের কোন অংশটা সবচেয়ে বেশি বদলাল?"), choices: [
    part("react", t("The part while reacting", "প্রতিক্রিয়ার অংশ"), reacting),
    part("brake", t("The part while braking", "ব্রেকের অংশ"), braking),
    choice("none", t("Neither of them", "কোনোটাই না"), none, none
      ? t(`The car still needs ${n(film.react)} m to react and ${n(film.brake)} m to brake. What you changed lies outside these two parts.`, `গাড়ির এখনো প্রতিক্রিয়ায় ${n(film.react)} m আর ব্রেকে ${n(film.brake)} m লাগে। তুমি যা বদলেছ, তা এই দুই অংশের বাইরে।`)
      : t(`One of them is ${n(most)} m different now. Compare the bars.`, `এদের একটা এখন ${n(most)} m আলাদা। দাগগুলো তুলনা করো।`), [reacting, braking]),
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
/** What differs from the film, number by number. Everything else stayed as it was. */
export const changesOf = (e: Experiment) => [...e.changed.map((q) => ({ id: q, name: LIMITS[q].name, was: value(q, read(filmRoad(e))[q]), now: value(q, read(e.other)[q]) })), ...(decidesAtStart(e) ? [{ id: "start", note: t("Both drivers decide at the start. Otherwise a fast car would reach the wall before anybody brakes.", "দুই চালকই শুরুতেই সিদ্ধান্ত নেয়। নইলে কেউ ব্রেক করার আগেই দ্রুত গাড়ি দেয়ালে পৌঁছাত।") }] : [])];
const decidesAtStart = (e: Experiment) => e.changed.includes("speed") && !e.changed.includes("decision");
const value = (q: Quantity, x: number): T => { const s = `${n(x, 2)} ${LIMITS[q].unit}`; return t(s, s); };
/** With several changes both cars drive the learner's road. Against the original, the film's car has its own road again. */
const filmRoad = (e: Experiment): Setup => ({ ...e.film, road: { ...e.film.road, D: ROAD.D } });
export const withOriginal = (e: Experiment): Experiment => ({ ...e, film: filmRoad(e) });

/* The numbers that a learner can tap and change. Every change goes through check(), like the words. */
export const STEPS: Record<Quantity, number> = { speed: 5, deceleration: 1, reaction: 0.1, distance: 10, decision: 0.25 };
export const numbersOf = (e: Experiment | null, at: number) => {
  const now = read(e ? e.other : filmSetup(at, []));
  return QUANTITIES.map((q) => ({ id: q, name: LIMITS[q].name, value: Number(now[q].toFixed(2)), unit: LIMITS[q].unit, min: LIMITS[q].min, max: LIMITS[q].max, step: STEPS[q], changed: Boolean(e?.changed.includes(q)) }));
};
/** What a change leaves alone. It says where to look and leaves the why to the question that follows. */
export function staysOf(e: Experiment, q: Quantity): T {
  const { film, other } = compare(e);
  const [r, a] = [n(other.setup.reaction, 2), n(other.setup.road.a)];
  return q === "speed" ? t(`The reaction still takes ${r} s, and the car still loses ${a} m/s every second. Watch how both parts of the road change.`, `প্রতিক্রিয়ায় এখনো ${r} s লাগে, আর গাড়ি প্রতি সেকেন্ডে ${a} m/s বেগই হারায়। রাস্তার দুটো অংশ কীভাবে বদলায় দেখো।`)
    : q === "deceleration" ? t(`The road while reacting is still ${n(other.react)} m. Watch the part while braking.`, `প্রতিক্রিয়ার রাস্তা এখনো ${n(other.react)} m। ব্রেকের অংশটা দেখো।`)
    : q === "reaction" ? t(`The road while braking is still ${n(other.brake)} m. Watch the part before the brakes work.`, `ব্রেকের রাস্তা এখনো ${n(other.brake)} m। ব্রেক কাজ করার আগের অংশটা দেখো।`)
    : q === "distance" ? t(`The car still needs ${n(other.total)} m. Only the wall stands somewhere else.`, `গাড়ির এখনো ${n(other.total)} m লাগে। শুধু দেয়ালটা অন্য জায়গায়।`)
    : t(`Reacting and braking still need ${n(other.react)} m and ${n(other.brake)} m. Watch the road before the decision: ${n(other.wait)} m in place of ${n(film.wait)} m.`, `প্রতিক্রিয়া আর ব্রেকে এখনো ${n(other.react)} m আর ${n(other.brake)} m লাগে। সিদ্ধান্তের আগের রাস্তাটা দেখো: ${n(film.wait)} m এর বদলে ${n(other.wait)} m।`);
}
/** "Let me predict": the engine decides which of these comes true. */
export function predictionOf(e: Experiment): Quest {
  const { other } = compare(e);
  const { run } = other;
  const hits = Boolean(run.touch);
  const exact = !hits && run.over > -0.05;
  const [need, road] = [n(other.total), n(other.setup.road.D)];
  const facts = t(`The car needs ${need} m, and the wall stands after ${road} m`, `গাড়ির ${need} m লাগে, আর দেয়াল ${road} m দূরে`);
  return { ask: t("What will happen?", "কী হবে?"), choices: [
    choice("stops", t("It stops before the wall", "দেয়ালের আগে থামবে"), !hits && !exact, !hits && !exact ? t(`${facts.en}: ${n(-run.over)} m stay free.`, `${facts.bn}: ${n(-run.over)} m খালি থাকে।`) : t(`${facts.en}. Add up waiting, reacting and braking.`, `${facts.bn}। অপেক্ষা, প্রতিক্রিয়া আর ব্রেক যোগ করো।`)),
    choice("exact", t("It stops right at the wall", "ঠিক দেয়ালের সামনে থামবে"), exact, exact ? t(`${facts.en}. Not a hand’s breadth is left.`, `${facts.bn}। একটুও জায়গা বাকি নেই।`) : t(`${facts.en}. These two would have to be equal.`, `${facts.bn}। দুটো সমান হতে হতো।`)),
    choice("hits", t("It hits the wall", "দেয়ালে লাগবে"), hits, hits ? t(`${facts.en}. It still has ${n(run.touch!.v * 3.6)} km/h at the wall.`, `${facts.bn}। দেয়ালে তখনো বেগ ${n(run.touch!.v * 3.6)} km/h।`) : t(`${facts.en}, so the road is long enough.`, `${facts.bn}, তাই রাস্তা যথেষ্ট।`)),
  ] };
}
