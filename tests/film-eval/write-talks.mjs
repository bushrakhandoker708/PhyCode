// Gemma 4 writes statements and whole conversations for the film. It never sees Phi's words, answers or rules. Goes on where it stopped.
// node tests/film-eval/write-talks.mjs <raw.json> [seed] [memory]   memory: only conversations, ten kinds of viewer, three languages
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const out = process.argv[2], SEED = Number(process.argv[3] ?? 31000);
const { scenes } = JSON.parse(readFileSync(new URL("../../public/films/missing-14-metres/scenes.json", import.meta.url), "utf8"));
const LANG = { en: "English", bn: "Bengali, in Bengali letters", bl: "Banglish: Bengali written with English letters, the way young people in Bangladesh type in chats" };
const WHO = ["a 15-year-old who writes short and without care", "a curious adult who is new to physics", "a first-year student", "a pupil who is a bit lost and makes typing mistakes"];
const film = (s) => `A short film shows a car that has to stop before a wall. The numbers of the film: speed 20 m/s, 60 m to the wall, brakes that slow the car by 8 m/s every second, a driver who needs 0.7 s to react. The viewer paused the film. Picture: ${s.seen}\nBeside the film is a helper. It can explain, and it can run the drive again with another speed, road, braking or reaction time, side by side with the first car.\n`;
const DID = [["speed", "The viewer has just doubled the speed. Two cars drive side by side: 20 m/s and 40 m/s. Everything else is the same for both."], ["distance", "The viewer has just made the road to the wall twice as long: 120 m. The car and its speed are the same as before."], ["deceleration", "The viewer has just made the brakes half as strong. Two cars drive side by side, with the same speed and the same driver."], ["reaction", "The viewer has just made the driver react more slowly. Two cars drive side by side, with the same speed and the same brakes."]];
const SAY = ["a WRONG reason for the difference between the two cars, as the viewer believes it", "a RIGHT reason or a right observation about the two cars", "a guess about how the drive ends or how much longer a part gets, before looking closely"];
const PLAN = ["a viewer who tries one change after another and wants to know why", "a viewer who often says unclearly what shall change", "a viewer who also asks for things that this experiment does not have", "a viewer who gives own reasons, and some of them are wrong", "a viewer who writes very short messages that only make sense after the message before, and points back to earlier steps without naming them", "a viewer who suddenly asks about something else, and later comes back to the car", "a viewer whose messages are full of spelling mistakes"];
const MORE = ["a viewer who often asks about the present state of the car on the screen after a change", "a viewer who changes the mind, takes changes back and returns to something from earlier", "a viewer who first guesses what will happen, then runs it and compares with the guess"];
const jobs = [];
if (process.argv[4] === "memory") [...PLAN, ...MORE].forEach((plan, i) => ["en", "bn", "bl"].forEach((lang, k) => jobs.push({ group: "talk", after: null, lang, n: 6, plan: i, scene: scenes[(i * 3 + k * 2 + 2) % scenes.length].id, tell: `The viewer is ${WHO[(i + k) % 4]}, and is ${plan}. Write the 6 messages that this viewer types one after another in one conversation. Later messages go on from earlier ones. Write only the viewer's messages. Language: ${LANG[lang]}.` })));
else {
DID.forEach(([after, tell], i) => ["en", "en", "bn", "bl"].forEach((lang, k) => SAY.forEach((what, j) => jobs.push({ group: `statement-${["wrong", "right", "guess"][j]}`, after, lang, n: 2, scene: scenes[(i * 4 + k + j) % scenes.length].id, tell: `${tell}\nThe viewer is ${WHO[(i + k + j) % 4]}. Write 2 different short messages. Each one states ${what}. They are statements, not requests. Language: ${LANG[lang]}.` }))));
PLAN.forEach((plan, i) => ["en", "en", "bn", "bl"].forEach((lang, k) => jobs.push({ group: "talk", after: null, lang, n: 6, plan: i, scene: scenes[(i * 3 + k * 2 + 1) % scenes.length].id, tell: `The viewer is ${WHO[(i + k) % 4]}, and is ${plan}. Write the 6 messages that this viewer types one after another in one conversation. Later messages go on from earlier ones. Write only the viewer's messages. Language: ${LANG[lang]}.` })));
}
const done = existsSync(out) ? JSON.parse(readFileSync(out, "utf8")) : [];
for (let i = done.length; i < jobs.length; i++) {
  const { tell, ...job } = jobs[i];
  const r = await fetch("http://127.0.0.1:11434/api/chat", { method: "POST", body: JSON.stringify({ model: "gemma4:e4b-it-qat", stream: false, think: false, format: { type: "object", properties: { messages: { type: "array", items: { type: "string" }, minItems: job.n, maxItems: job.n } }, required: ["messages"] }, options: { temperature: 0.9, seed: SEED + i, num_predict: 700 }, messages: [{ role: "user", content: `${film(scenes.find((s) => s.id === job.scene))}\n${tell}\nAnswer as JSON: {"messages": [...]}` }] }) });
  const { message } = await r.json();
  let messages = []; try { messages = JSON.parse(message.content).messages; } catch {}
  done.push({ ...job, messages }); writeFileSync(out, JSON.stringify(done, null, 1));
}
console.log(done.length, "requests,", done.flatMap((d) => d.messages).length, "messages");
