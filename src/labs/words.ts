import type { Run } from "./physics.ts";
import { FIRST_PULL } from "./tasks.ts";

/** What a student reads while playing, in everyday words. Every list of three is: below the goal, on it, above it. */
type Three = [string, string, string];
export interface Words {
  /** For the picture card. */
  card: string;
  /** Why the sliders matter, without the answer. */
  why: string;
  /** The first step, for somebody who has never been here. */
  set: string;
  /** The question before the run. */
  ask: string;
  bets: (goal: number) => Three;
  ends: Three;
  read: (run: Run) => string;
  /** What to change after a miss, below and above the goal. */
  tips: [string, string];
}
const n = (x: number) => String(Number(x.toFixed(Math.abs(x) < 10 ? 2 : 1)));
const whole = (x: number) => Math.round(x).toLocaleString("en");
const MUCH: Three = ["Too little", "On target", "Too much"];
const sizes = (unit: string) => (goal: number): Three => [`Less than ${n(goal)} ${unit}`, `About ${n(goal)} ${unit}`, `More than ${n(goal)} ${unit}`];

export const WORDS: Record<string, Words> = {
  "kinetic-energy": {
    card: "How hard does a moving cart hit?",
    why: "Heavier or faster means more energy.",
    set: "Set the mass and the speed of the cart.",
    ask: "How hard will it hit?",
    bets: (goal) => [`Less than ${whole(goal)} J`, `About ${whole(goal)} J`, `More than ${whole(goal)} J`],
    ends: MUCH,
    read: (run) => `${whole(run.result)} J`,
    tips: ["Try a faster or heavier cart.", "Try a slower or lighter cart."],
  },
  projectile: {
    card: "Can you hit a target with a throw?",
    why: "Faster goes further. The angle matters too.",
    set: "Set the speed and the angle of the throw.",
    ask: "Where will it land?",
    bets: () => ["Before the target", "On the target", "Past the target"],
    ends: ["Too short", "On target", "Too far"],
    read: (run) => `it landed at ${n(run.result)} m`,
    tips: ["Try more speed, or an angle closer to 45°.", "Try less speed."],
  },
  velocity: {
    card: "How fast is the car after six seconds?",
    why: "The car starts with one speed and gains more every second.",
    set: "Set the starting speed and the acceleration.",
    ask: "How fast will it be after 6 seconds?",
    bets: (goal) => [`Slower than ${n(goal)} m/s`, `About ${n(goal)} m/s`, `Faster than ${n(goal)} m/s`],
    ends: ["Too slow", "On target", "Too fast"],
    read: (run) => `${n(run.result)} m/s`,
    tips: ["Try more acceleration.", "Try less acceleration."],
  },
  displacement: {
    card: "Where does the car end up?",
    why: "A faster start or more acceleration takes it further.",
    set: "Set the starting speed and the acceleration.",
    ask: "Where will the car be after 5 seconds?",
    bets: () => ["Before the line", "On the line", "Past the line"],
    ends: ["Too short", "On target", "Too far"],
    read: (run) => `it ended at ${n(run.result)} m`,
    tips: ["Try more acceleration.", "Try less acceleration."],
  },
  "second-law": {
    card: "Same pull, more load. What changes?",
    why: "The same pull moves a heavy load more slowly.",
    set: "Choose how much is loaded on the platform.",
    ask: "How quickly will it speed up?",
    bets: sizes("m/s²"),
    ends: ["Too slow", "On target", "Too quick"],
    read: (run) => `${n(run.result)} m/s²`,
    tips: ["Try a lighter load.", "Try a heavier load."],
  },
  momentum: {
    card: "What does one ball give to the other?",
    why: "Heavier or faster means more momentum.",
    set: "Set the mass and the speed of the white ball.",
    ask: "How much momentum will it bring?",
    bets: sizes("kg·m/s"),
    ends: MUCH,
    read: (run) => `${n(run.result)} kg·m/s`,
    tips: ["Try a faster or heavier ball.", "Try a slower or lighter ball."],
  },
  gravity: {
    card: "How far does gravity reach?",
    why: "Further away, gravity is weaker.",
    set: "Choose how far the craft flies out.",
    ask: "How strong will gravity be there?",
    bets: () => ["Weaker than asked", "Just right", "Stronger than asked"],
    ends: ["Too weak", "On target", "Too strong"],
    read: (run) => `${Number(run.result.toPrecision(3))} of the pull on the ground`,
    tips: ["Try closer to the planet.", "Try further out."],
  },
  attraction: {
    card: "What makes two worlds pull harder?",
    why: "More mass or less distance means a stronger pull.",
    set: "Change one thing: a mass or the distance.",
    ask: "How strong will the pull be?",
    bets: () => ["Weaker than asked", "Just right", "Stronger than asked"],
    ends: ["Too weak", "On target", "Too strong"],
    read: (run) => (Math.abs(run.result / FIRST_PULL - 1) < 0.005 ? "the pull did not change" : `${n(run.result / FIRST_PULL)} times the first pull`),
    tips: ["Try more mass, or less distance.", "Try less mass, or more distance."],
  },
  "orbital-speed": {
    card: "How do you stay in orbit?",
    why: "Further out, gravity is weaker, so a circle needs less speed.",
    set: "Choose how far out the satellite starts.",
    ask: "What will the satellite do?",
    bets: () => ["Fly further out", "Go round in a circle", "Fall closer"],
    ends: ["Too fast for a circle there", "On target", "Too slow for a circle there"],
    read: (run) => `a circle needs ${whole(run.result)} m/s`,
    tips: ["Try closer to the Earth.", "Try further out."],
  },
  pressure: {
    card: "How hard does deep water press?",
    why: "The deeper you go, the more water presses down.",
    set: "Choose how deep the probe goes.",
    ask: "How hard will the water press there?",
    bets: (goal) => [`Less than ${whole(goal)} Pa`, `About ${whole(goal)} Pa`, `More than ${whole(goal)} Pa`],
    ends: MUCH,
    read: (run) => `${whole(run.result)} Pa`,
    tips: ["Try deeper.", "Try less deep."],
  },
  buoyancy: {
    card: "How much air lifts a sunken cannon?",
    why: "A bigger bag of air pushes up harder.",
    set: "Choose how much air is in the bag.",
    ask: "What will the cannon do?",
    bets: () => ["Sink", "Stay in place", "Rise"],
    ends: ["It sinks", "On target", "It rises"],
    read: (run) => `the push is ${whole(run.result)} N`,
    tips: ["Try more air.", "Try less air."],
  },
};
/** Below, on or above the goal. */
export const sideOf = (off: number, within: number) => (Math.abs(off) <= within + 1e-9 ? 0 : off < 0 ? -1 : 1);
