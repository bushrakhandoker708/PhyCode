import { PLANETS } from "../mission/escape.ts";
import { climbOf, TILT, type Climb } from "../mission/hunt.ts";
import { t, type T } from "../phi/words.ts";
import { only, plain, resolve, type Change, type Choice, type Quest } from "./propose.ts";

/**
 * What Phi may do beside a launch. The same rules as beside the braking film: a sentence or a model only proposes,
 * check() refuses what is not on the list or outside its limits, and the energy and the orbit give every number.
 */
export const SKY = ["speed", "angle", "pull"] as const;
export type SkyQuantity = (typeof SKY)[number];
export const WORLDS = ["earth", "mars", "moon", "jupiter"] as const;
export type WorldId = (typeof WORLDS)[number];
export interface Launch {
  /** km/s */
  v: number;
  /** Degrees above the horizon. */
  lean: number;
  world: WorldId;
  /** How strongly the planet pulls, compared with the real one. */
  pull: number;
}
export type ProposeSky = { do: "compare"; set?: Partial<Record<SkyQuantity, Change>>; from?: WorldId } | { do: "show_maths" | "try_it" | "undo" | "compare_original" | "reset" };
export interface SkyExperiment {
  mine: Launch;
  other: Launch;
  changed: (SkyQuantity | "world")[];
}
export type SkyAction = ({ do: "compare" } & SkyExperiment) | { do: "show_maths" | "try_it" | "undo" | "compare_original" | "reset" };
export type SkyChecked = { ok: true; action: SkyAction } | { ok: false; why: T };

export const SKY_LIMITS: Record<SkyQuantity, { min: number; max: number; unit: string; name: T }> = {
  speed: { min: 0.5, max: 25, unit: "km/s", name: t("the speed", "বেগ") },
  angle: { min: 5, max: 90, unit: "°", name: t("the launch angle", "উৎক্ষেপণের কোণ") },
  pull: { min: 0.1, max: 5, unit: "×", name: t("the strength of gravity", "মহাকর্ষের জোর") },
};
const PLACE: Record<WorldId, T> = { earth: t("From the Earth", "পৃথিবী থেকে"), mars: t("From Mars", "মঙ্গল থেকে"), moon: t("From the Moon", "চাঁদ থেকে"), jupiter: t("From Jupiter", "বৃহস্পতি থেকে") };
const n = (x: number, places = 1) => String(Number(x.toFixed(places)));
const NO = (why: T): SkyChecked => ({ ok: false, why });
const UNKNOWN = t("I cannot do that beside this launch. I can change the angle, the gravity or the planet, and the speed after your search.", "এই উৎক্ষেপণের পাশে আমি সেটা করতে পারি না। আমি কোণ, মহাকর্ষ বা গ্রহ বদলাতে পারি, আর তোমার খোঁজ শেষ হলে বেগও।");
const LAUNCH_FIRST = t("Launch once first. Then I can fly the same rocket again with one thing changed.", "আগে একবার উৎক্ষেপণ করো। তারপর একটা জিনিস বদলে আমি একই রকেট আবার ওড়াতে পারব।");
const read = (l: Launch): Record<SkyQuantity, number> => ({ speed: l.v, angle: l.lean, pull: l.pull });

/**
 * `v` is the learner's latest launch. While they still search, another speed is refused, and so is any strength of gravity but one half:
 * free tests with chosen numbers would find the answer without a launch.
 */
export function checkSky(x: unknown, { v, over, now: before }: { v: number | null; over: boolean; now?: SkyExperiment | null }): SkyChecked {
  if (!plain(x)) return NO(UNKNOWN);
  if (x.do === "show_maths" || x.do === "try_it" || x.do === "reset") return only(x, ["do"]) ? { ok: true, action: { do: x.do } } : NO(UNKNOWN);
  if (x.do === "undo" || x.do === "compare_original") {
    if (!only(x, ["do"])) return NO(UNKNOWN);
    return before && v !== null && Math.abs(before.mine.v - v) < 1e-9 ? { ok: true, action: { do: x.do } } : NO(t("Nothing is changed yet. This is your own launch.", "এখনো কিছু বদলানো হয়নি। এটা তোমার নিজের উৎক্ষেপণ।"));
  }
  if (x.do !== "compare" || !only(x, ["do", "set", "from"])) return NO(UNKNOWN);
  const set = x.set ?? {};
  if (!plain(set) || !only(set, SKY) || (x.from !== undefined && !WORLDS.includes(x.from as WorldId))) return NO(UNKNOWN);
  const asked = SKY.filter((q) => set[q] !== undefined);
  if (!asked.length && x.from === undefined) return NO(UNKNOWN);
  if (v === null) return NO(LAUNCH_FIRST);
  const mine: Launch = { v, lean: TILT, world: "earth", pull: 1 };
  // A new launch starts a new experiment. Otherwise the earlier changes stay.
  const kept = before && Math.abs(before.mine.v - v) < 1e-9 ? before.other : mine;
  const [was, now] = [read(mine), read(kept)];
  for (const q of asked) {
    const next = resolve(set[q], was[q], now[q]);
    if (next === null) return NO(UNKNOWN);
    if (!over && q === "speed" && Math.abs(next - v) > 1e-9) return NO(t("Another speed costs a launch while you search. Choose it on the scale and launch.", "খোঁজার সময় অন্য বেগ মানে আরেকটা উৎক্ষেপণ। স্কেলে বেছে নিয়ে উৎক্ষেপণ করো।"));
    if (!over && q === "pull" && Math.abs(next - 0.5) > 1e-9 && Math.abs(next - 1) > 1e-9) return NO(t("While you search I only offer half the gravity. After your search you can choose any strength.", "খোঁজার সময় আমি শুধু অর্ধেক মহাকর্ষ দেখাতে পারি। খোঁজ শেষ হলে যেকোনো জোর বেছে নিতে পারবে।"));
    const { min, max, unit, name } = SKY_LIMITS[q];
    if (next < min - 1e-9 || next > max + 1e-9) return NO(t(`For ${name.en} this experiment goes from ${min} to ${max} ${unit}. You asked for ${n(next, 2)}.`, `${name.bn}: এই পরীক্ষায় ${min} থেকে ${max} ${unit} পর্যন্ত চলে। তুমি চেয়েছ ${n(next, 2)}।`));
    now[q] = Math.min(max, Math.max(min, next));
  }
  const world = (x.from as WorldId | undefined) ?? kept.world;
  // Two weakened pulls on another planet would be one more free test, so the search allows one of them at a time.
  if (!over && world !== "earth" && Math.abs(now.pull - 1) > 1e-9) return NO(t("While you search I change the planet or the gravity, not both. Say “reset” to begin again.", "খোঁজার সময় আমি গ্রহ অথবা মহাকর্ষ বদলাই, দুটো একসঙ্গে নয়। আবার শুরু করতে “reset” বলো।"));
  const other: Launch = { v: now.speed, lean: now.angle, world, pull: now.pull };
  const changed = [...SKY.filter((q) => Math.abs(now[q] - was[q]) > 1e-6), ...(world !== "earth" ? (["world"] as const) : [])];
  if (!changed.length) return NO(t("That is your own launch. What shall I change?", "এটা তোমার নিজের উৎক্ষেপণ। কী বদলাব?"));
  if (before && kept === before.other && world === kept.world && SKY.every((q) => Math.abs(read(kept)[q] - now[q]) < 1e-6)) return NO(t("That is the experiment you see now. What shall I change next?", "এই পরীক্ষাটাই এখন দেখছ। এরপর কী বদলাব?"));
  return { ok: true, action: { do: "compare", mine, other, changed } };
}

export interface Flight {
  launch: Launch;
  climb: Climb;
  /** Megajoules for every kilogram: what the push gives, and what the whole climb costs. The page shows them after the search only: the cost gives the answer away. */
  gives: number;
  costs: number;
}
const placeOf = ({ world, pull }: Launch) => ({ ...PLANETS[world], mu: PLANETS[world].mu * pull });
export function flightOf(launch: Launch): Flight {
  const p = placeOf(launch);
  return { launch, climb: climbOf(launch.v, launch.lean, p), gives: (launch.v * launch.v) / 2, costs: p.mu / p.radius };
}
export const endsSky = ({ climb: c }: Flight): T => (c.bound ? t(`climbs to ${Math.round(c.top)} km and falls back`, `${Math.round(c.top)} km পর্যন্ত উঠে ফিরে আসে`) : t("escapes", "মুক্ত হয়ে যায়"));

function titleOf(mine: Launch, other: Launch, changed: SkyExperiment["changed"]): T {
  const all = changed.map((q): T => {
    if (q === "world") return PLACE[other.world];
    if (q === "angle") return t(`Launched at ${n(other.lean)}°`, `${n(other.lean)}° কোণে`);
    if (q === "speed") return Math.abs(other.v / mine.v - 2) < 1e-6 ? t("Twice the speed", "দ্বিগুণ বেগ") : t(`${n(other.v, 2)} km/s`, `${n(other.v, 2)} km/s`);
    return Math.abs(other.pull - 0.5) < 1e-6 ? t("Half the gravity", "অর্ধেক মহাকর্ষ") : t(`${n(other.pull, 2)} times the gravity`, `${n(other.pull, 2)} গুণ মহাকর্ষ`);
  });
  return t(all.map((x) => x.en).join(", "), all.map((x) => x.bn).join(", "));
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
/** The question back. The right choice comes from the energies of the two launches. No choice names the answer of the search. */
function questsOf(mine: Flight, other: Flight, changed: SkyExperiment["changed"]): Quest[] {
  const [gives, costs] = [other.gives / mine.gives, other.costs / mine.costs];
  const more = (k: number) => (near(k, 1) ? t("is the same as before", "আগের মতোই") : t(`is ${n(k, 2)} times what it was`, `আগের ${n(k, 2)} গুণ`));
  const [push, climb] = [t(`The energy of the push ${more(gives).en}`, `ধাক্কার শক্তি ${more(gives).bn}`), t(`the energy that the climb costs ${more(costs).en}`, `উঠতে যে শক্তি লাগে তা ${more(costs).bn}`)];
  const [g, k] = [!near(gives, 1), !near(costs, 1)];
  const c = (id: string, text: T, right: boolean, says: T): Choice => ({ id, text, right, says });
  const why = {
    gives: g ? t("It comes from the launch speed alone, and you changed the speed", "এটা শুধু ছাড়ার বেগ থেকে আসে, আর তুমি বেগ বদলেছ") : t("It comes from the launch speed alone, and the speed is still the same", "এটা শুধু ছাড়ার বেগ থেকে আসে, আর বেগ একই আছে"),
    costs: k ? t("It comes from the gravity and the size of the planet, and you changed that", "এটা গ্রহের মহাকর্ষ আর আকার থেকে আসে, আর তুমি সেটা বদলেছ") : t("It comes from the gravity and the size of the planet, and those are still the same", "এটা গ্রহের মহাকর্ষ আর আকার থেকে আসে, আর সেগুলো একই আছে"),
  };
  return [{ ask: t("What did your change make different?", "তোমার বদলে কী আলাদা হলো?"), choices: [
    c("gives", t("The energy that the push gives", "ধাক্কা যে শক্তি দেয়"), g && !k, t(`${why.gives.en}.${g && k ? " But that is only half of it." : ""}`, `${why.gives.bn}।${g && k ? " কিন্তু এটা অর্ধেক কথা।" : ""}`)),
    c("costs", t("The energy that the climb costs", "উঠতে যে শক্তি লাগে"), !g && k, t(`${why.costs.en}.${g && k ? " But that is only half of it." : ""}`, `${why.costs.bn}।${g && k ? " কিন্তু এটা অর্ধেক কথা।" : ""}`)),
    c("both", t("Both", "দুটোই"), g && k, t(`${push.en}, and ${climb.en}.`, `${push.bn}, আর ${climb.bn}।`)),
    c("none", changed.includes("angle") ? t("Neither. Only the direction", "কোনোটাই না। শুধু দিক") : t("Neither of them", "কোনোটাই না"), !g && !k, g || k
      ? t(`Something did change: ${g ? push.en.replace("The", "the") : climb.en}.`, `কিছু একটা বদলেছে: ${g ? push.bn : climb.bn}।`)
      : t("The push gives the same energy and the climb costs the same. Only the path is another one.", "ধাক্কা একই শক্তি দেয়, উঠতেও একই শক্তি লাগে। শুধু পথটা আলাদা।")),
  ] }];
}
export function compareSky(e: SkyExperiment) {
  const [mine, other] = [flightOf(e.mine), flightOf(e.other)];
  return { mine, other, title: titleOf(e.mine, e.other, e.changed), quests: questsOf(mine, other, e.changed) };
}
/** What differs from the learner's own launch, one by one. */
export const changesOfSky = (e: SkyExperiment) => e.changed.map((q) => q === "world"
  ? { id: q, name: t("the planet", "গ্রহ"), was: PLACE[e.mine.world], now: PLACE[e.other.world] }
  : { id: q, name: SKY_LIMITS[q].name, was: value(q, e.mine), now: value(q, e.other) });
const value = (q: SkyQuantity, l: Launch): T => { const x = `${n(read(l)[q], 2)} ${SKY_LIMITS[q].unit}`; return t(x, x); };
