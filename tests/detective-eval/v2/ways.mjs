// Runs the old rules and the active engine on a file of programs and prints what each says. For the protocol see PROTOCOL.md.
import { problem } from "../../../src/problems/catalog.ts";
import { detect, META, plan } from "../../../src/problems/detective.ts";
import { investigate } from "../../../src/problems/investigator.ts";
import { LAWS } from "../../../src/problems/suspects.ts";
import { EXTRA as SECOND } from "./extra.ts";
import { EXTRA3 } from "../v3/extra.ts";
import { EXTRA4 } from "../v4/extra.ts";
export const EXTRA = { ...SECOND, ...EXTRA3, ...EXTRA4 };
export const setup = (id) => {
  if (!EXTRA[id]) return { p: problem(id), law: LAWS[id], meta: META[id] };
  const { problem: p, meta, equation } = EXTRA[id];
  META[id] ??= meta; // the old rules read the inputs from here
  return { p, meta, law: { equation, inputs: { pendulum: ["L", "g"], "wire-heat": ["I", "R", "t"], "total-stop": ["v", "r", "a"] }[id] ?? EXTRA[id].inputs } };
};
/** Answers: { say: "ok" } | { say: "one", kinds: [k] } | { say: "ask", kinds } | { say: "?" } */
export function rules(id, todo, results) {
  const f = detect(setup(id).p, todo, results);
  return !f ? { say: "ok", kinds: [] } : f.category ? { say: "one", kinds: [f.category] } : { say: "?", kinds: [] };
}
export function active(id, todo, results, code, prior) {
  const { p, law, meta } = setup(id);
  const c = investigate(p, law, meta, todo, results, code, prior);
  return !c ? { say: "ok", kinds: [] } : { say: c.level === "open" ? "?" : c.level, kinds: c.kinds, tests: c.steps.length, two: c.two, does: c.left.slice(0, 3).map((s) => `${s.id} ${s.share.toFixed(2)}`) };
}
export const plans = (rows) => rows.map(({ id }) => plan(setup(id).p));
