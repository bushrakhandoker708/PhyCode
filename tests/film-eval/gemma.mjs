// Gemma 4 as the interpreter: it picks one move from the allowed list. The answer goes through the same checks as Phi's.
// node --no-warnings --experimental-strip-types tests/film-eval/gemma.mjs frozen.txt <out.json>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { filmOf } from "../../src/phi/film.ts";
import { film, read, sceneById } from "./lib.mjs";
const rows = read(process.argv[2]), out = process.argv[3], k = filmOf(film), Q = ["speed", "distance", "deceleration", "reaction", "decision"];
const moves = ["explain", "change", "ask_back", "cannot_answer", "show_maths", "show_picture", "simpler", "replay", "try_it", "coding_challenge", "say_in_bengali", "reset"];
const notes = k.notes.map((n) => `${n.id}: ${n.asked[0]}`).join("\n");
const format = { type: "object", properties: { move: { type: "string", enum: moves }, note: { type: "string", enum: k.notes.map((n) => n.id) }, quantity: { type: "string", enum: Q }, how: { type: "string", enum: ["value", "times", "add"] }, number: { type: "number" } }, required: ["move", "note", "quantity", "how", "number"] };
const done = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : [];
for (const r of rows.slice(done.length)) {
  const text = `You help a viewer beside a film about a car that brakes before a wall: speed 20 m/s, distance 60 m, deceleration 8 m/s², reaction 0.7 s, decision after 1.75 s.\nScene: ${sceneById(r.scene).seen}\n${r.after ? `The viewer has just changed: ${r.after}.\n` : ""}Choose one move for the message. The message can be English, Bengali or Bengali in English letters.\n- explain: choose the note that answers it.\n- change: the viewer wants another value. quantity, how (value in SI units, times the film's number, or add) and number.\n- ask_back: a change is wanted but not of what.\n- cannot_answer: another subject, impossible or not in this experiment.\nThe other moves have clear names. Unused fields get any value.\nNotes:\n${notes}\n\nMessage: ${r.q}`;
  const t = Date.now(), res = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, format, options: { temperature: 0, seed: 1, num_predict: 120 }, messages: [{ role: "user", content: text }] }) });
  let a = { move: "cannot_answer" }; try { a = JSON.parse((await res.json()).message.content); } catch {}
  const act = { show_maths: "show_maths", show_picture: "divide_triangle", try_it: "try_it", reset: "reset" }[a.move], s = sceneById(r.scene);
  const reaction = { kind: { explain: "explain", change: "change", ask_back: "choose", cannot_answer: "unknown", coding_challenge: "challenge" }[a.move] ?? "do", topic: a.move === "explain" ? a.note : null, propose: a.move === "change" ? { do: "compare", set: { [a.quantity]: { [a.how]: a.number } } } : act ? { do: act } : a.move === "replay" ? { do: "replay_scene", from: s.start, to: s.end } : undefined, simple: a.move === "simpler", bengali: a.move === "say_in_bengali", challenge: a.move === "coding_challenge" || undefined };
  done.push({ n: r.n, ms: Date.now() - t, said: a, reaction }); writeFileSync(out, JSON.stringify(done));
}
console.log(done.length, "answers");
