import { valueOf } from "../learn/equations.ts";
import { show as plain, type Env } from "../learn/expr.ts";
import { twin } from "./compare.ts";
import type { Run } from "./physics.ts";
import { dialsOf, FIRST_PULL, labEquation, TASKS } from "./tasks.ts";

/**
 * What a run teaches. Every number comes from the equation of the world and from the student's own run.
 * Nothing here gives the setting away, except the last hint, and only when the student asks for it.
 */
export interface Feedback {
  /** How much of the target was reached, where a share means something. */
  title: string | null;
  /** Target, result and difference, with their unit. */
  rows: [string, string][];
  /** The question after a miss. */
  ask: string;
  /** One after the other, each giving a little more. */
  hints: string[];
}
interface Lesson {
  /** Sliders to change alone, the most telling one first. */
  knobs: string[];
  /** The relationship in everyday words: the first hint. */
  rule: string;
  /** What is measured, as in "4 times the energy". */
  what: string;
  /** A share of the target means something: twice as much is twice as much. */
  share?: boolean;
  /** Everyday names of the sliders. */
  names?: Record<string, string>;
  /** The result in a unit that says more. */
  scale?: number;
  unit?: string;
  /** After the target is reached: a question that leads on, and where it leads. */
  then: (run: Run) => string;
  next: string;
}
const n = (x: number) => {
  const r = Number(Math.abs(x) >= 1000 ? x.toFixed(0) : Math.abs(x) >= 100 ? x.toFixed(1) : x.toPrecision(3));
  return (r === 0 ? 0 : r).toLocaleString("en", { maximumFractionDigits: 6 }).replace("-", "\u2212");
};

export const LESSONS: Record<string, Lesson> = {
  "kinetic-energy": {
    knobs: ["v", "m"],
    rule: "Mass counts once, but speed counts twice: the energy grows with the speed times itself.",
    what: "the energy",
    share: true,
    then: ({ values: { m, v } }) => {
      const other = twin({ m, v });
      if (!other) return "Which other cart would bring the same energy? And does it have the same momentum too?";
      const { m: m2, v: v2 } = other;
      return `A cart of ${n(m2)} kg at ${n(v2)} m/s brings the same energy. Does it have the same momentum too?`;
    },
    next: "momentum",
  },
  velocity: { knobs: ["a", "u"], rule: "The car keeps its first speed and gains the acceleration once every second, for 6 seconds.", what: "the speed", then: () => "You know how fast it is after 6 seconds. How far did it get?", next: "displacement" },
  displacement: { knobs: ["a", "u"], rule: "The first speed carries it for all 5 seconds. The acceleration adds more distance with every second.", what: "the distance", then: () => "Something must push the car to speed it up. How does the push depend on the load?", next: "second-law" },
  "second-law": { knobs: ["m"], rule: "The pull is shared by the whole load: more load, less acceleration for each kilogram.", what: "the acceleration", share: true, then: ({ values: { m } }) => `Now ${n(m)} kg are moving. What does a moving thing give to what it hits?`, next: "momentum" },
  momentum: {
    knobs: ["v", "m"],
    rule: "Mass and speed count the same here. Twice of one gives twice the momentum.",
    what: "the momentum",
    share: true,
    unit: "kg m/s",
    names: { m: "mass", v: "speed" },
    then: ({ values: { m, v } }) => (m * 2 <= 0.9 ? `A ball of ${n(m * 2)} kg at ${n(v / 2)} m/s has the same momentum. Does it bring the same energy too?` : `A ball of ${n(m / 2)} kg at ${n(v * 2)} m/s has the same momentum. Does it bring the same energy too?`),
    next: "kinetic-energy",
  },
  projectile: {
    knobs: ["v", "angle"],
    rule: "A faster ball goes further and also stays longer in the air. The angle shares the speed between up and forwards.",
    what: "the distance",
    share: true,
    then: ({ values: { angle } }) => (Math.abs(angle - 45) > 2 ? "There is one more angle that lands in the same place at this speed. Can you find it?" : "At 45° the throw goes furthest. How far up does gravity still pull it back?"),
    next: "gravity",
  },
  gravity: { knobs: ["r"], rule: "Gravity spreads out like light from a lamp: the distance counts twice.", what: "the pull", share: true, unit: "×", names: { r: "distance" }, then: () => "Up here gravity is weaker, but not gone. How fast must a satellite be to stay up?", next: "orbital-speed" },
  attraction: { knobs: ["m2", "m1", "r"], rule: "Each mass counts once. The distance counts twice, and it works the other way round.", what: "the pull", share: true, scale: 1 / FIRST_PULL, unit: "×", names: { m1: "mass of the Earth", m2: "mass of the Moon", r: "distance" }, then: () => "Both pull equally hard on each other. Why does the Moon move so much more?", next: "second-law" },
  "orbital-speed": { knobs: ["r"], rule: "Further out gravity is weaker, so a slower satellite can stay in its circle.", what: "the speed a circle needs", names: { r: "distance" }, then: () => "This speed makes a circle. How fast must it be to leave and never come back?", next: "gravity" },
  pressure: { knobs: ["h"], rule: "Every metre of water adds the same weight on top.", what: "the pressure", share: true, then: () => "Deep water presses harder from below than from above. What does that do to a bag of air?", next: "buoyancy" },
  buoyancy: { knobs: ["V"], rule: "The water pushes up as hard as the water weighs that the bag pushes away.", what: "the push", share: true, names: { V: "air in the bag" }, then: () => "The cannon floats without moving. What would a deeper bag feel?", next: "pressure" },
};

/** The coding problem that belongs to a world. A world without one leads to its own equation in Python. */
export const SOLVE: Record<string, { problem: string; title: string; idea: string }> = {
  "kinetic-energy": { problem: "kinetic-energy", title: "Energy of a moving car", idea: "Formula" },
  velocity: { problem: "fastest-athlete", title: "The fastest stretch of a race", idea: "Arrays" },
  displacement: { problem: "detect-collision", title: "Detect the first collision", idea: "Sorting and sweep" },
  "second-law": { problem: "latest-brake", title: "Emergency braking: the last safe moment", idea: "Conditions" },
  momentum: { problem: "billiard-line", title: "Billiard balls in a line", idea: "Event simulation" },
  projectile: { problem: "clear-the-wall", title: "Clear the wall", idea: "Binary search or algebra" },
  buoyancy: { problem: "floating-fluid", title: "The lightest fluid that floats it", idea: "Binary search" },
};
const MISSION = { href: "/mission/escape-from-earth", title: "Mission: Escape from Earth", idea: "Binary search" };
export const codeOf = (id: string) => (id === "gravity" || id === "orbital-speed" ? MISSION : SOLVE[id] ? { href: `/solve/${SOLVE[id].problem}`, title: SOLVE[id].title, idea: SOLVE[id].idea } : { href: `/practice/debug?model=${id}`, title: `${labEquation(id).title} in Python`, idea: "Formula" });

const result = (id: string, values: Env) => valueOf(labEquation(id), values);
/** The setting of one slider that reaches the goal, with all others as they are. Null when there is none. */
export function reach(id: string, knob: string, values: Env, goal: number): number | null {
  const dial = dialsOf(id).find((v) => v.id === knob);
  if (!dial) return null;
  const { within } = TASKS[id];
  let best: [number, number] | null = null;
  const steps = Math.round((dial.max - dial.min) / dial.step);
  for (let i = 0; i <= steps; i++) {
    const x = Number((dial.min + i * dial.step).toPrecision(12));
    const off = Math.abs(result(id, { ...values, [knob]: x }) - goal);
    if (off <= within && (!best || off < best[1] - 1e-9)) best = [x, off];
  }
  return best && best[0];
}

export function feedback(id: string, run: Run, goal: number): Feedback {
  const lesson = LESSONS[id];
  const task = TASKS[id];
  const unit = lesson.unit ?? labEquation(id).unit;
  const k = lesson.scale ?? 1;
  const [got, want] = [run.result * k, goal * k];
  const off = got - want;
  const orbit = id === "orbital-speed";
  const show = (x: number) => `${n(x)} ${unit}`;
  const part = got / want;
  const near = Math.abs(off) <= task.within * k + 1e-9 * k;
  const share = lesson.share && want > 0 && got >= 0;
  const percent = Math.round(part * 100) === 100 ? (part * 100).toFixed(1) : String(Math.round(part * 100));
  // In orbit the target is the speed that the satellite has, and the result is the speed that a circle needs there.
  const rows: [string, string][] = orbit
    ? [["Its speed", show(want)], ["A circle needs", show(got)], [off > 0 ? "Too slow by" : "Too fast by", show(Math.abs(off))]]
    : [["Target", show(want)], ["You got", show(got)], [off < 0 ? "Missing" : "Too much", show(Math.abs(off))]];

  // A rule of the challenge counts from the first settings.
  const values = task.rule ? { ...run.values, ...task.start } : run.values;
  const held = task.fix?.(goal) ?? {};
  const dials = dialsOf(id);
  const name = (knob: string) => lesson.names?.[knob] ?? dials.find((v) => v.id === knob)!.name.toLowerCase();
  /** A slider position as the slider itself writes it, and kilometres in space. */
  const setting = (knob: string, x: number) => (orbit && knob === "r" ? `${n(x / 1000)} km` : `${plain(x).replace("-", "\u2212")} ${measure(knob)}`);
  const measure = (knob: string) => dials.find((v) => v.id === knob)!.unit;
  const knobs = lesson.knobs.filter((x) => !(x in held));
  const fits = knobs.map((knob) => ({ knob, x: reach(id, knob, values, goal) }));
  const fit = fits.find((f) => f.x !== null) as { knob: string; x: number } | undefined;
  const times = share && part > 0 ? want / part / want : 0;
  const aim = task.rule ? `Can you get ${n(want)} times the first pull` : orbit ? "Can you find the distance where its speed makes a circle?" : times >= 1.05 ? `Can you get ${n(Number(times.toPrecision(2)))} times ${lesson.what}` : share && times ? `Can you bring ${lesson.what} down to ${Math.round(100 / part)}% of this` : off < 0 ? `Can you add ${show(-off)}` : `Can you take away ${show(off)}`;
  const only = fit && knobs.length > 1 ? ` by changing only the ${name(fit.knob)}` : "";
  const ask = near ? "" : orbit ? aim : `${aim}${only}?`;

  const hints = [lesson.rule];
  const knob = fit?.knob ?? knobs[0];
  const at = values[knob];
  const now = result(id, values) * k;
  if (lesson.share && at > 0 && now > 0) {
    const twice = (result(id, { ...values, [knob]: at * 2 }) * k) / now;
    if (twice > 0) hints.push(`Twice the ${name(knob)} gives ${Math.abs(twice - 2) < 1e-9 ? "twice" : Math.abs(twice - 0.5) < 1e-9 ? "half" : Math.abs(twice - 0.25) < 1e-9 ? "only a quarter of" : `${n(twice)} times`} ${lesson.what}.`);
  } else if (!orbit) {
    const more = result(id, { ...values, [knob]: at + 1 }) * k - now;
    hints.push(`${plain(1)} ${measure(knob)} more ${name(knob)} adds ${show(more)}.`);
  } else hints.push(`Four times the distance halves ${lesson.what}.`);
  if (fit) hints.push(`${knobs.length > 1 ? `Set the ${name(fit.knob)} to` : "Try"} ${setting(fit.knob, fit.x)}${knobs.length > 1 ? " and leave the rest" : ""}.`);
  else {
    // One slider is not enough: the other one gets a middle value first.
    const pair = knobs.length > 1 ? middle(id, knobs, values, goal) : null;
    if (pair) hints.push(`One slider is not enough here. Try ${knobs.map((x) => `${name(x)} ${setting(x, pair[x])}`).join(" and ")}.`);
  }
  return { title: share && !near ? off < 0 ? `You reached ${percent}% of the target.` : `That is ${percent}% of the target.` : null, rows, ask, hints };
}
function middle(id: string, [a, b]: string[], values: Env, goal: number): Env | null {
  const dial = dialsOf(id).find((v) => v.id === b)!;
  const steps = Math.round((dial.max - dial.min) / dial.step);
  // From the middle of the slider outwards.
  for (let i = 0; i <= steps; i++) {
    const at = Math.round(steps / 2) + (i % 2 ? 1 : -1) * Math.ceil(i / 2);
    if (at < 0 || at > steps) continue;
    const y = Number((dial.min + at * dial.step).toPrecision(12));
    const x = reach(id, a, { ...values, [b]: y }, goal);
    if (x !== null) return { [a]: x, [b]: y };
  }
  return null;
}
