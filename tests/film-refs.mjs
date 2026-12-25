// Messages that only make sense after the one before. The experiment lives on as the page keeps it. These phrases were used to build the rules, so they prove no quality.
import assert from "node:assert/strict";
import { check } from "../src/investigate/propose.ts";
import { askFilm } from "../src/phi/film.ts";
import { poseOf } from "../src/phi/pose.ts";
import { film, length, scenes } from "./film-eval/lib.mjs";
const run = (lines) => {
  let now = null, past = [], talk = null;
  for (const [q, want, kind] of lines) {
    const a = askFilm(q, { film, at: 40, scenes, talk, experiment: now });
    if (a.propose) { const c = check(a.propose, { at: 40, length, now }); if (c.ok && c.action.do === "compare") { past.push(now); now = c.action; } else if (c.ok && c.action.do === "undo") now = past.pop() ?? null; else if (c.ok && c.action.do === "reset") [now, past] = [null, []]; }
    talk = a.talk;
    const o = now?.other, is = o ? [o.road.v, o.road.D, o.road.a, Number(o.reaction.toFixed(2))] : [20, 60, 8, 0.7];
    assert.deepEqual(is, want, q); if (kind) assert.equal(a.kind, kind, q);
    assert.ok(poseOf(a) !== "right" || a.verdict === "right", q);
  }
};
const F = [20, 60, 8, 0.7], D = [40, 60, 8, 0.7];
run([["double the speed", D], ["Why did that happen?", D, "explain"], ["Double it again.", D], ["What about the other one?", D, "choose"], ["Explain the previous step.", D, "explain"], ["Make the brakes weaker.", [40, 60, 4, 0.7]], ["Go back to the first experiment.", F, "do"], ["Can I explain it to you?", F, "do"]]);
run([["make the reaction time 1.4 s", [20, 60, 8, 1.4]], ["Show me without equations.", [20, 60, 8, 1.4], "explain"], ["the other way round", [20, 60, 8, 0.35]], ["now do the same with the brakes", [20, 60, 4, 0.35]], ["what did we change so far?", [20, 60, 4, 0.35], "do"], ["undo that", [20, 60, 8, 0.35]]]);
run([["speed 30", [30, 60, 8, 0.7]], ["a bit more", [37.5, 60, 8, 0.7]], ["same but with weaker brakes", [37.5, 60, 4, 0.7]], ["who won the world cup", [37.5, 60, 4, 0.7], "unknown"], ["why is my answer incorrect?", [37.5, 60, 4, 0.7], "explain"]]);
run([["গতি দ্বিগুণ করো", D], ["আগেরটা বোঝাও", D, "explain"], ["অন্যটা?", D, "choose"], ["প্রথম পরীক্ষায় ফিরে যাও", F, "do"]]);
run([["speed double koro", D], ["ager ta bujhao", D, "explain"], ["equation chara dekhao", D, "explain"], ["prothom experiment e fire jao", F, "do"], ["brake komay dao", [20, 60, 4, 0.7]]]);
run([["what hapens if the brakse are weeker", [20, 60, 4, 0.7]], ["doubel the sped", [40, 60, 4, 0.7]], ["waht if reacton time is 2 sec", [40, 60, 4, 2]]]);
console.log("film references ok: 6 conversations in three languages, one with spelling mistakes");
