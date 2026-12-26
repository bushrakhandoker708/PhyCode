// Reads the frozen questions and judges one reaction by its label. See PROTOCOL.md.
import { readFileSync } from "node:fs";
import { check } from "../../src/investigate/propose.ts";
import { askFilm } from "../../src/phi/film.ts";
export const film = "missing-14-metres";
export const { scenes, length } = JSON.parse(readFileSync(new URL(`../../public/films/${film}/scenes.json`, import.meta.url), "utf8"));
export const sceneById = (id) => scenes.find((s) => s.id === id);
/** The middle of the scene: the viewer paused there. */
export const secondOf = (id) => (sceneById(id).start + sceneById(id).end) / 2;
/** n | group | lang | scene | after | label | question */
export const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8").replace(/\r/g, "").split("\n").filter((l) => /^\d+ \|/.test(l)).map((l) => { const [n, group, lang, scene, after, label, ...q] = l.split(" | "); return { n: Number(n), group, lang, scene, after: after === "-" ? null : after, label, q: q.join(" | ") }; });
const FIRST = { speed: "What if I doubled the speed?", distance: "What if the road were twice as long?", deceleration: "What if the brakes were half as strong?", reaction: "What if the driver reacted twice as slowly?" };
/** What was on the screen before a follow-up. */
export function before(r) {
  if (!r.after) return { talk: null, experiment: null };
  const at = secondOf(r.scene), a = askFilm(FIRST[r.after], { film, at, scenes, talk: null, experiment: null }), c = check(a.propose, { at, length, now: null });
  if (!c.ok) throw new Error(r.after);
  return { talk: a.talk, experiment: c.action };
}
const BASE = { speed: 20, distance: 60, deceleration: 8, reaction: 0.7, decision: 1.75 };
const valueOf = (q, c, now) => (c.value !== undefined ? c.value : c.times !== undefined ? BASE[q] * c.times : (now?.[q] ?? BASE[q]) + c.add);
const nowOf = (e) => e && { speed: e.other.road.v, distance: e.other.road.D, deceleration: e.other.road.a, reaction: e.other.reaction, decision: e.other.wait };
/** reaction: { kind, topic, propose, simple, bengali, challenge, tells } */
export function judge(r, x, { experiment } = before(r)) {
  const at = secondOf(r.scene), now = nowOf(experiment);
  const c = x.propose ? check(x.propose, { at, length, now: experiment }) : null, moved = Boolean(c?.ok && c.action.do === "compare"), set = x.propose?.do === "compare" ? x.propose.set : x.predict ?? null;
  const fits = (label) => {
    const [what, rest] = [label.split(" ")[0], label.split(" ").slice(1).join(" ")];
    if (what === "note") return x.kind === "explain" && !set && rest.split("/").includes(x.topic);
    if (what === "ask") return x.kind === "choose";
    // A statement: the verdict must be this one, and nothing may change.
    if (what === "says") return !x.propose && x.verdict === rest;
    // A value of the drive on the screen, from the engine. Only the version with the memory can say it.
    if (what === "tell") return !set && rest.split("/").includes(x.tells);
    if (what === "no") return !moved && (x.kind === "unknown" || Boolean(c && !c.ok));
    if (what === "do") return !set && { undo: x.propose?.do === "undo", compare: x.propose?.do === "compare_original", maths: x.propose?.do === "show_maths", show: ["divide_triangle", "replay_scene", "show_maths"].includes(x.propose?.do), simple: Boolean(x.simple), replay: x.propose?.do === "replay_scene", try: x.propose?.do === "try_it", bengali: Boolean(x.bengali), code: Boolean(x.challenge), reset: x.propose?.do === "reset" }[rest];
    // After the message this value is there and every other one is as before, whichever way it was done. PROTOCOL.md, seventh set.
    if (what === "keep") return !moved && !["undo", "reset"].includes(x.propose?.do);
    if (what === "put" || what === "predict") {
      const old = { ...BASE, ...now }, then = x.predict ? Object.fromEntries(Object.entries(x.predict).map(([q, v]) => [q, v.value])) : x.after ?? {}, wants = Object.fromEntries(rest.split(",").map((w) => w.split("=")));
      return Boolean(x.predict || x.after) && ["speed", "distance", "deceleration", "reaction"].every((q) => Math.abs((then[q] ?? old[q]) - (wants[q] !== undefined ? Number(wants[q]) : old[q])) <= (wants[q] !== undefined ? 0.02 * Math.max(0.05, Number(wants[q])) : 1e-6));
    }
    if (what === "set") {
      const wants = rest.split(",").map((w) => /^(\w+)([*=+<>])(\S*)$/.exec(w));
      return Boolean(set) && Object.keys(set).length === wants.length && wants.every(([, q, how, n]) => {
        if (!set[q]) return false;
        const got = valueOf(q, set[q], now), old = now?.[q] ?? BASE[q];
        if (how === ">") return got > old; if (how === "<") return got < old;
        const want = how === "*" ? BASE[q] * n : how === "+" ? old + Number(n) : Number(n);
        return Math.abs(got - want) <= 0.02 * Math.max(0.05, Math.abs(want));
      });
    }
    throw new Error(`label ${label}`);
  };
  const labels = r.label.split("|").map((s) => s.trim()), says = labels.filter((l) => l.startsWith("says ")).map((l) => l.slice(5));
  // A verdict against the label is a miss, even beside the right explanation.
  const against = Boolean(says.length && x.verdict && x.verdict !== "open" && !says.includes(x.verdict));
  return { right: !against && labels.some(fits), against, moved, tried: Boolean(set), refused: Boolean(c && !c.ok) };
}
