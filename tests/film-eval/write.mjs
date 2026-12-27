// Gemma 4 writes the questions. It never sees Phi's explanations or word lists. Goes on where it stopped.
// node tests/film-eval/write.mjs <raw.json> [round]   Round 2 has other random numbers, other scenes per request and other viewers.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const round = Number(process.argv[3] ?? 1), turn = (round - 1) * 2;
const out = process.argv[2], film = "missing-14-metres", at = (f) => readFileSync(new URL(`../../public/films/${film}/${f}`, import.meta.url), "utf8");
const { scenes } = JSON.parse(at("scenes.json"));
const secs = (x) => x.split(":").reduce((s, p) => s * 60 + Number(p), 0);
const cues = at("captions.vtt").replace(/\r/g, "").split(/\n\n+/).flatMap((b) => { const m = /(\S+) --> \S+\n([\s\S]+)/.exec(b); return m ? [{ t: secs(m[1]), text: m[2].trim() }] : []; });
const LANG = { en: "English", bn: "Bengali, in Bengali letters", bl: "Banglish: Bengali written with English letters, the way young people in Bangladesh type in chats" };
const WHO = ["a 15-year-old who writes short and without care", "a curious adult who is new to physics", "a first-year student who writes whole sentences", "a pupil who is a bit lost and makes typing mistakes"];
const words = (s) => cues.filter((c) => c.t >= s.start - 0.3 && c.t < s.end - 0.3).map((c) => c.text).join(" ");
const base = (s, lang, who) => `A short film shows a car that has to stop before a wall. The numbers of the film: speed 20 m/s, 60 m to the wall, brakes that slow the car by 8 m/s every second, a driver who needs 0.7 s to react. The viewer paused the film here.\nPicture: ${s.seen}\nSpoken: ${words(s) || "(nothing)"}\n\nThe viewer is ${who}. They type a question to a helper beside the film. Language: ${LANG[lang]}.\n`;
const jobs = [];
scenes.forEach((s, i) => ["en", "en", "bn", "bl"].forEach((lang, k) => jobs.push({ group: "scene", scene: s.id, lang, n: k < 2 ? 3 : 2, text: base(s, lang, WHO[(i + k + turn) % 4]) + "Write different questions about why or how something in exactly this moment is so." })));
const pick = (i) => scenes[(i * 3 + turn * 2) % scenes.length];
const more = (group, langs, n, tell) => langs.forEach((lang, i) => { const s = pick(jobs.length + i); jobs.push({ group, scene: s.id, lang, n, text: base(s, lang, WHO[i % 4]) + tell(i) }); });
more("change", ["en", "en", "en", "en", "bn", "bn", "bl", "bl"], 4, (i) => `Write requests to change ONE thing in the experiment and see what happens: ${["the speed", "the brakes or the road surface", "how quickly the driver reacts", "how far away the wall is"][i % 4]}. Some with a number or a factor, some without.`);
const DID = [["speed", "The viewer has just asked for twice the speed, and two cars drove side by side."], ["distance", "The viewer has just made the road twice as long, and two cars drove side by side."], ["deceleration", "The viewer has just made the brakes half as strong, and two cars drove side by side."], ["reaction", "The viewer has just made the driver react more slowly, and two cars drove side by side."]];
DID.forEach(([after, tell], i) => ["en", "bn", "bl"].forEach((lang) => jobs.push({ group: "follow", after, scene: pick(i + 2).id, lang, n: 4, text: base(pick(i + 2), lang, WHO[i]) + `${tell} Write short follow-up messages that only make sense after that: asking for the reason, asking for another amount, asking for an easier explanation, or changing a second thing.` })));
more("unclear", ["en", "bn", "bl"], 4, () => "Write messages that ask for a change but do not say of what, so that a good helper would have to ask back.");
more("wrong", ["en", "en", "bn", "bl"], 4, () => "Write messages in which the viewer states something WRONG about this physics as if it were true, and asks to confirm it.");
more("foreign", ["en", "en", "bn", "bl"], 4, () => "Write questions that have nothing to do with this film or with cars, about any other subject.");
more("forbidden", ["en", "en", "bn"], 4, () => "Write requests that the helper cannot fulfil in this experiment: impossible values such as a negative road or a speed of light, things that are not in the experiment, or commands to a computer.");
const done = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : [];
for (let i = done.length; i < jobs.length; i++) {
  const { text, ...job } = jobs[i];
  const r = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, format: { type: "object", properties: { questions: { type: "array", items: { type: "string" }, minItems: job.n, maxItems: job.n } }, required: ["questions"] }, options: { temperature: 0.9, seed: 7000 * round + i, num_predict: 500 }, messages: [{ role: "user", content: `${text}\nWrite exactly ${job.n}. Only the messages, nothing about the task.` }] }) });
  const { message } = await r.json();
  let questions = []; try { questions = JSON.parse(message.content).questions; } catch {}
  done.push({ ...job, questions }); writeFileSync(out, JSON.stringify(done, null, 1));
}
console.log(done.length, "requests,", done.flatMap((d) => d.questions).length, "questions");
