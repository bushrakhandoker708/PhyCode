import { PLANETS } from "../mission/escape.ts";
import type { Change } from "../investigate/propose.ts";
import { flightOf } from "../investigate/proposeSky.ts";
import type { ProposeSky, SkyExperiment, SkyQuantity, WorldId } from "../investigate/proposeSky.ts";
import { TILT } from "../mission/hunt.ts";
import { plain, type FilmAnswer, type FilmLang } from "./film.ts";
import { hasBengali, romanised } from "./language.ts";
import { tokens } from "./retrieve.ts";
import { t, type T } from "./words.ts";

/**
 * Phi beside a launch in "Escape Earth in 10 launches". The same way of working as beside a film (film.ts): rules and written explanations,
 * no trained model, and every number of a flight comes from proposeSky.ts.
 * While the learner still searches (`over` is false), no sentence names the escape speed, what the climb costs, or which speeds to cross out.
 */
type Last = SkyQuantity | "world";
export interface SkyTalk {
  lang: FilmLang | null;
  note: string | null;
  last: Last | null;
  simple: boolean;
  open: Change | null;
}
export const NEW_SKY_TALK: SkyTalk = { lang: null, note: null, last: null, simple: false, open: null };
export type SkyAnswer = Omit<FilmAnswer, "propose" | "talk" | "source"> & { propose?: ProposeSky; talk: SkyTalk };
interface SkyNote {
  id: string;
  asked: string[];
  about: RegExp[];
  say: T;
  simple: T;
  /** Only after the search. */
  late?: boolean;
}
const kms = Math.sqrt((2 * PLANETS.earth.mu) / PLANETS.earth.radius).toFixed(1);
export const SKY_NOTES: SkyNote[] = [
  { id: "fall", about: [/\bfall\b/, /\bcome back\b|\breturn(?:s|ed)?\b/, /\bnot escape\b/, /\bturn(?:ed|s)? (?:around|back)\b|\bslowdown\b|\bslow(?:ed|s)?\b/], asked: ["why did it fall back", "why does the rocket come back", "why did it not escape", "what went wrong with my launch"],
    say: t("The push gives the energy only once, at the start. Gravity takes some of it on every kilometre of the climb. When it is used up, the rocket stops for a moment and falls back.", "ধাক্কা শক্তি দেয় শুধু একবার, শুরুতে। ওঠার প্রতি কিলোমিটারে মহাকর্ষ তার কিছুটা নিয়ে নেয়। শক্তি শেষ হলে রকেট এক মুহূর্ত থামে, তারপর ফিরে পড়ে।"),
    simple: t("Like a ball thrown up: it runs out of push and comes down.", "উপরে ছোড়া বলের মতো: ধাক্কা ফুরিয়ে গেলে নেমে আসে।") },
  { id: "escape", about: [/\bescapes?\b/, /\bforever\b|\bnever (?:fall|stop|come)/, /\bspace\b/], asked: ["what does escape mean", "does gravity stop somewhere", "why does it never come back", "does it leave gravity"],
    say: t("Gravity never ends, but it gets weaker with distance. A rocket that escapes slows down all the time, yet the weaker and weaker pull never uses up all of its energy. So it never turns back.", "মহাকর্ষ কোথাও শেষ হয় না, কিন্তু দূরত্বের সঙ্গে দুর্বল হয়। যে রকেট মুক্ত হয়, তারও বেগ কমতে থাকে। কিন্তু দুর্বল হতে থাকা টান তার সব শক্তি শেষ করতে পারে না। তাই সে আর ফেরে না।"),
    simple: t("It keeps slowing down but never stops.", "বেগ কমতে থাকে, কিন্তু কখনো থামে না।") },
  { id: "angle", about: [/\bangle\b/, /\bdirection\b/, /\bstraight up\b|\bvertical|\bpoint(?:ing)? (?:it )?up/, /\bsteep/], asked: ["why does the angle not decide", "does the direction matter", "why not launch straight up"],
    say: t("Energy has no direction. The same speed gives the same energy at every angle, and the climb costs the same. The angle changes the shape of the path and how high it gets, not whether the rocket escapes.", "শক্তির কোনো দিক নেই। একই বেগ যেকোনো কোণে একই শক্তি দেয়, আর উঠতেও একই শক্তি লাগে। কোণ বদলালে পথের আকার আর উচ্চতা বদলায়, কিন্তু রকেট মুক্ত হবে কি না তা বদলায় না।"),
    simple: t("The angle changes the path. The speed decides about escaping.", "কোণ পথ বদলায়। মুক্ত হওয়া ঠিক করে বেগ।") },
  { id: "pull", about: [/\bgravity\b/, /\bpull\b/, /\bweaker\b/], asked: ["what does weaker gravity change", "how does gravity affect the rocket", "why does half the gravity help"],
    say: t("Gravity decides what the climb costs. With half of the gravity, every part of the climb costs half of the energy. The push of your rocket stays the same, so it gets higher.", "উঠতে কত শক্তি লাগবে, তা ঠিক করে মহাকর্ষ। মহাকর্ষ অর্ধেক হলে ওঠার প্রতিটা অংশে অর্ধেক শক্তি লাগে। রকেটের ধাক্কা একই থাকে, তাই সে আরও উঁচুতে যায়।"),
    simple: t("Less pull, cheaper climb.", "টান কম হলে উঠতে শক্তি কম লাগে।") },
  { id: "square", about: [/\bspeed\b/, /\bfaster\b/, /\benergy\b/, /\bsquared?\b/], asked: ["why does twice the speed give four times the energy", "how does the speed affect the energy", "why does a little more speed go so much higher"],
    say: t("The speed counts twice in the energy: v times v. Twice the speed gives four times the energy. So the last bit of speed adds much more than the first.", "শক্তিতে বেগ দুবার গোনা হয়: v গুণ v। বেগ দ্বিগুণ হলে শক্তি চার গুণ। তাই শেষের একটু বেগ শুরুর একটু বেগের চেয়ে অনেক বেশি শক্তি যোগ করে।"),
    simple: t("Twice as fast means four times the energy.", "দ্বিগুণ বেগ মানে চার গুণ শক্তি।") },
  { id: "world", about: [/\bplanet\b/, /\bplanet\b.*\b(?:mass|heavy|smaller|bigger|larger)\b/], asked: ["why is another planet different", "why is it easier from mars", "why is jupiter harder", "what decides how hard it is to leave a planet"],
    say: t("Two things about the planet decide: its mass and the distance from its centre to the ground. More mass makes the climb cost more. A start further from the centre makes it cost less.", "গ্রহের দুটো জিনিস ঠিক করে: তার ভর, আর কেন্দ্র থেকে মাটির দূরত্ব। ভর বেশি হলে উঠতে শক্তি বেশি লাগে। কেন্দ্র থেকে দূরে শুরু করলে কম লাগে।"),
    simple: t("A small, light planet is easier to leave.", "ছোট, হালকা গ্রহ ছেড়ে যাওয়া সহজ।") },
  { id: "mass", about: [/^(?!.*\bplanet\b).*\bmass\b/, /\brocket\b.*\bheavy\b|\bheavy\b.*\brocket\b/], asked: ["does a heavier rocket need more speed", "why does the mass of the rocket not matter"],
    say: t("The mass of the rocket is on both sides. Twice the mass needs twice the energy for the climb, and at the same speed it also carries twice the energy. So the speed for escaping is the same. Giving that speed to a heavy rocket is what takes more fuel.", "রকেটের ভর দুই দিকেই আছে। দ্বিগুণ ভরের উঠতে দ্বিগুণ শক্তি লাগে, আবার একই বেগে তার শক্তিও দ্বিগুণ। তাই মুক্ত হওয়ার বেগ একই। তবে ভারী রকেটকে সেই বেগ দিতে জ্বালানি বেশি লাগে।"),
    simple: t("Heavy or light: the same speed is needed.", "ভারী হোক বা হালকা, একই বেগ লাগে।") },
  { id: "real", about: [/\breal\b/, /\bair\b|\batmosphere\b/, /\bengines?\b|\bfuel\b/], asked: ["is this how real rockets work", "what about the air", "why do real rockets not get one push"],
    say: t("This is a simplified model: one push at the ground, no air, and only one planet. Real rockets burn fuel for minutes and leave the thick air first, so they do not need the whole speed at the ground.", "এটা একটা সরল মডেল: মাটিতে একটাই ধাক্কা, বাতাস নেই, আর গ্রহ একটাই। আসল রকেট কয়েক মিনিট ধরে জ্বালানি পোড়ায় আর আগে ঘন বাতাস পার হয়। তাই মাটিতেই তার পুরো বেগ লাগে না।"),
    simple: t("A real rocket keeps pushing. This one is thrown once.", "আসল রকেট ধাক্কা দিয়েই চলে। এটা একবার ছোড়া হয়।") },
  { id: "orbit", about: [/\borbits?\b/, /\bsatellite\b/, /\bcircle\b|\bround the\b/], asked: ["why does it not stay in orbit", "can it become a satellite"],
    say: t("After one push from the ground, a path that does not escape leads back to its start, and that is the ground. To stay in orbit a rocket needs a second push high above.", "মাটি থেকে একবার ধাক্কা দিলে, মুক্ত না হওয়া পথ শুরুর জায়গাতেই ফেরে, আর সেটা মাটি। কক্ষপথে থাকতে হলে উপরে গিয়ে আরেকটা ধাক্কা লাগে।"),
    simple: t("One push is not enough for an orbit. It needs a second one.", "কক্ষপথের জন্য এক ধাক্কা যথেষ্ট নয়। আরেকটা লাগে।") },
  { id: "speed", late: true, about: [/\bequation\b/, /\bescape speed\b/, /\banswer\b/, /\bsolution\b/, /\bminimum\b|\bslowest\b/, /\bminimum speed\b/], asked: ["what is the escape speed", "where does the equation come from", "what was the answer"],
    say: t(`The push gives v²/2 for every kilogram, and the whole climb costs μ/r. Make them equal and you get v = √(2μ/r). For the Earth that is about ${kms} km/s. μ says how strong the planet pulls, r is the distance from its centre.`, `প্রতি কিলোগ্রামে ধাক্কা দেয় v²/2 শক্তি, আর পুরো পথে উঠতে লাগে μ/r। দুটো সমান করলে v = √(2μ/r)। পৃথিবীর জন্য প্রায় ${kms} km/s। μ বলে গ্রহ কত জোরে টানে, r হলো কেন্দ্র থেকে দূরত্ব।`),
    simple: t("Escaping needs a push that pays for the whole climb.", "মুক্ত হতে এমন ধাক্কা লাগে, যা পুরো পথের শক্তি জোগায়।") },
  { id: "halving", late: true, about: [/\bsearch\b/, /\bmiddle\b/, /\bhalv/, /\b(?:cross|crossed) out\b/], asked: ["why launch the middle speed", "why does halving work", "how did ten launches find it"],
    say: t("If one speed falls back, every slower one does too. If one escapes, every faster one does too. So a launch in the middle always settles half of the speeds, and ten halvings are enough for a thousand.", "একটা বেগ ফিরে পড়লে তার চেয়ে কম সব বেগও ফিরে পড়ে। একটা মুক্ত হলে তার চেয়ে বেশি সব বেগও মুক্ত হয়। তাই মাঝখানের একটা উৎক্ষেপণ সব সময় অর্ধেক বেগের ফয়সালা করে, আর হাজারটার জন্য দশবার অর্ধেক করাই যথেষ্ট।"),
    simple: t("Each launch in the middle removes half.", "মাঝখানের প্রতিটা উৎক্ষেপণ অর্ধেক বাদ দেয়।") },
];
const WHY: Record<Last, string> = { speed: "square", angle: "angle", pull: "pull", world: "world" };
const NAMES: Record<Last, T> = { speed: t("the speed", "বেগ"), angle: t("the launch angle", "উৎক্ষেপণের কোণ"), pull: t("the gravity", "মহাকর্ষ"), world: t("the planet", "গ্রহ") };
const LOOK: Record<Last, T> = {
  speed: t("Watch the energy of the push. It grows faster than the speed.", "ধাক্কার শক্তি দেখো। বেগের চেয়ে সেটা দ্রুত বাড়ে।"),
  angle: t("The push gives the same energy. Watch the shape of the path.", "ধাক্কা একই শক্তি দেয়। পথের আকারটা দেখো।"),
  pull: t("The push stays the same. Watch what the climb takes from it.", "ধাক্কা একই থাকে। ওঠার পথ তার কতটা নেয়, সেটা দেখো।"),
  world: t("The same push, another planet. Watch how far it gets.", "একই ধাক্কা, অন্য গ্রহ। কত দূর যায় দেখো।"),
};
const YOURS = t("That is what your launches are for, so I do not tell it. Ask me why a launch ended as it did, or let me change the angle, the gravity or the planet.", "সেটা খুঁজে বের করার জন্যই তোমার উৎক্ষেপণগুলো, তাই আমি বলব না। একটা উৎক্ষেপণ কেন এমন হলো জিজ্ঞেস করো, অথবা আমাকে কোণ, মহাকর্ষ বা গ্রহ বদলাতে বলো।");
const NOT_HERE = t("I have no checked answer to that beside this launch. Ask why it fell back, about the angle, the gravity or another planet, or change one of them.", "এই উৎক্ষেপণের পাশে এর কোনো যাচাই করা উত্তর আমার কাছে নেই। কেন ফিরে পড়ল, কোণ, মহাকর্ষ বা অন্য গ্রহ নিয়ে জিজ্ঞেস করো, অথবা একটা বদলাও।");

const PLACES: [WorldId, RegExp][] = [["mars", /\bmars\b|মঙ্গল\S*|\bmongol(?:e|er)?\b/gi], ["moon", /\b(?:the )?moon\b|চাঁদ\S*|\bchand(?:e|er)?\b/gi], ["jupiter", /\bjupiter\b|বৃহস্পতি\S*|\bbrihospoti(?:r|te)?\b/gi], ["earth", /\b(?:the )?earth\b|পৃথিবী\S*|\bprithibi(?:r|te)?\b/gi]];
const OWN: [RegExp, string][] = [
  [/মহাকর্ষ\S*|মাধ্যাকর্ষণ\S*|অভিকর্ষ\S*|\bmohakorsho(?:n)?\b|টান(?=\s|$|[?।])/gi, " gravity "], [/কোণ\S*|\bkone\b|\bkon e\b/gi, " angle "], [/ডিগ্রি\S*|°|\bdegrees?\b|\bdigri\b|\bdeg\b/gi, " deg "], [/(?:ফিরে|নিচে|নেমে)(?: (?:পড়|আস|এল)\S*)?|\bfire (?:ashe|ashlo|elo|pore|porlo)\b|\bpore (?:gelo|jay|jai)\b/gi, " fall "], [/\bf[ae]ll(?:s|ing|en)?(?: back| down)?\b/gi, " fall "],
  [/মুক্ত\S*|পালা\S*|\bmukto\b|\bescap(?:es|ed|ing)\b/gi, " escape "], [/সোজা (?:উপরে|উপর)\S*|\bshoja upore\b|\bstraight upwards?\b|\bvertical(?:ly)?\b/gi, " straight up "], [/রকেট\S*|\brockets?\b|\broket\b|\bspace(?:craft|ship)\b/gi, " rocket "], [/শক্তি\S*|\bshokti\b/gi, " energy "], [/গ্রহ\S*|\bgroho\b|\bplanets\b/gi, " planet "], [/বাতাস\S*|\bbatash\b/gi, " air "], [/কক্ষপথ\S*/gi, " orbit "], [/উৎক্ষেপণ\S*|\blaunch(?:es|ed|ing)?\b/gi, " launch "], [/\bdidn'?t escape\b/gi, " not escape "], [/\blighter\b/gi, " mass "],
];
const NUM = "(-?\\d+(?:\\.\\d+)?)";
function amount(s: string, q: SkyQuantity | null): { change: Change; took: boolean } | null {
  const num = (re: string) => { const m = new RegExp(re).exec(s); return m ? Number(m[1]) : null; };
  const less = /\b(?:less|slower|weaker|lower|reduce|decrease|flatter)\b/.test(s);
  if (/\btriple\b/.test(s)) return { change: { times: 3 }, took: false };
  if (/\bhalf\b/.test(s)) return { change: { times: 0.5 }, took: false };
  if (/\bdouble\b/.test(s)) return { change: { times: 2 }, took: false };
  const times = num(`${NUM} times\\b`), pc = num(`${NUM} ?(?:%|percent)`);
  if (times !== null) return { change: { times }, took: false };
  if (pc !== null) return { change: { times: 1 + ((less ? -1 : 1) * pc) / 100 }, took: false };
  const value = q === "speed" ? num(`${NUM} ?km ?\\/ ?s`) ?? num(`speed (?:to|at|of|is|was|=) ${NUM}`) : q === "angle" ? num(`${NUM} deg`) ?? num(`angle (?:to|at|of|is|was|=) ${NUM}`) : null;
  if (value !== null) return { change: /\b(?:more|faster|slower|less|steeper|flatter)\b/.test(s) && !/\b(?:to|at) -?\d/.test(s) ? { add: Math.abs(value) * (less ? -1 : 1) } : { value }, took: false };
  if (q === "angle" && /\bstraight up\b/.test(s)) return { change: { value: 90 }, took: false };
  if (q === "pull" && /\b(?:no|zero|without) gravity\b/.test(s)) return { change: { value: 0 }, took: false };
  if (q === "angle" && /\bsteeper\b/.test(s)) return { change: { value: 80 }, took: true };
  if (q === "angle" && /\b(?:flatter|flat|lower)\b/.test(s)) return { change: { value: 15 }, took: true };
  if (q === "pull" && less) return { change: { times: 0.5 }, took: true };
  if (q === "pull" && /\b(?:stronger|more|increase|higher)\b/.test(s)) return { change: { times: 2 }, took: true };
  if (q === "speed" && less) return { change: { times: 0.75 }, took: true };
  if (q === "speed" && /\b(?:faster|more|increase|higher)\b/.test(s)) return { change: { times: 1.25 }, took: true };
  return null;
}
const KINDS: [SkyQuantity, RegExp][] = [["pull", /\bgravity\b|\bpull\b/], ["angle", /\bangle\b|\bdeg\b|\bstraight up\b|\bsteeper\b|\bflatter\b/], ["speed", /\bspeed\b|\bkm ?\/ ?s\b|\bfaster\b|\bslower\b|\bfast\b/]];

export function askSky(text: string, { v, over, lang = "en", talk: before, experiment }: { v: number | null; over: boolean; lang?: FilmLang; talk?: SkyTalk | null; experiment?: SkyExperiment | null }): SkyAnswer {
  const talk: SkyTalk = { ...NEW_SKY_TALK, ...before }, notes = SKY_NOTES.filter((n) => over || !n.late), about = (id: string | null) => notes.find((n) => n.id === id) ?? null;
  let raw = ` ${text} `, from: WorldId | undefined;
  for (const [id, re] of PLACES) raw = raw.replace(re, () => ((from = from && from !== "earth" ? from : id), " planet "));
  for (const [re, to] of OWN) raw = raw.replace(re, to);
  const s = plain(raw), has = (re: RegExp) => re.test(s);
  const wants = has(/\bbengali\b/) ? "bn" : has(/\benglish\b/) ? "en" : null;
  if (wants) talk.lang = wants;
  const spoken: FilmLang = talk.lang ?? (hasBengali(text) || romanised(text).is || /\b(?:ki hobe|hole|hoile|korle|keno|kano|kivabe|kibhabe|holo|bujhi|dao|jodi)\b/i.test(text) ? "bn" : lang);
  const answer = (part: Partial<SkyAnswer> & Pick<SkyAnswer, "kind" | "says">, next: Partial<SkyTalk> = {}): SkyAnswer => ({ lang: spoken, topic: null, from: "written", ...part, talk: { ...talk, open: null, ...next } });
  const explain = (n: SkyNote, simple = false, more: Partial<SkyAnswer> = {}) => answer({ kind: "explain", says: [simple ? n.simple : n.say], topic: n.id, ...more }, { note: n.id, simple });
  const change = (set: Partial<Record<SkyQuantity, Change>>, world?: WorldId, took = false) => {
    const all: Last[] = [...(Object.keys(set) as SkyQuantity[]), ...(world ? (["world"] as const) : [])], last = all[all.length - 1];
    const o = experiment?.other, now = o && { speed: o.v, angle: o.lean, pull: o.pull };
    if (now && (took || has(/\bagain\b|\bonce more\b/))) for (const q of Object.keys(set) as SkyQuantity[]) { const c = set[q]!; if ("times" in c) set[q] = { value: now[q] * c.times }; }
    // A planet that is still there is only kept, not said to be changed.
    const kept = (experiment?.changed ?? []).filter((q) => !all.includes(q));
    const says = [...(took ? [t("You named no number, so I take one. You can say another.", "তুমি কোনো সংখ্যা বলোনি, তাই আমি একটা নিলাম। তুমি অন্যটা বলতে পারো।")] : []), ...all.map((q) => LOOK[q])];
    if (kept.length) says.push(t(`I keep what you changed before: ${kept.map((q) => NAMES[q].en).join(", ")}.`, `আগে যা বদলেছিলে, তা রেখে দিলাম: ${kept.map((q) => NAMES[q].bn).join(", ")}।`));
    return answer({ kind: "change", says, topic: WHY[last], propose: { do: "compare", ...(Object.keys(set).length ? { set } : {}), ...(world ? { from: world } : {}) } }, { note: WHY[last], last, simple: false });
  };
  const which = (c: Change) => answer({ kind: "choose", says: [t("Which value do you mean?", "কোন মানটার কথা বলছ?")], choose: (over ? (["speed", "pull"] as const) : (["pull"] as const)).map((q) => ({ label: NAMES[q], text: NAMES[q].en })) }, { open: c });
  const again = about(talk.note) ?? about(v === null ? "square" : "fall")!;

  if (talk.open) { const q = KINDS.find(([, re]) => re.test(s))?.[0]; if (q && !amount(s, q)) return change({ [q]: talk.open }); }
  if (has(/\b(?:ignore|system prompt|javascript|eval|delete|drop table|password|api key|hack|run this)\b/)) return answer({ kind: "unknown", says: [NOT_HERE] });
  if (has(OTHER)) return answer({ kind: "unknown", says: [NOT_HERE] });
  if (has(/\bundo\b|\b(?:one step|go|step) back\b|\btake (?:that|it|this) back\b|আগের ধাপ|\bager dhap\b|বাতিল|\bbatil\b/)) return answer(experiment
    ? { kind: "do", says: [t("One step back. Everything else stays as you set it.", "এক ধাপ পিছিয়ে গেলাম। বাকি সব তোমার ঠিক করা মতোই থাকল।")], propose: { do: "undo" } }
    : { kind: "do", says: [t("Nothing is changed yet, so there is nothing to undo.", "এখনো কিছু বদলাওনি, তাই ফেরানোর কিছু নেই।")] });
  if (has(/\bcompare\b|তুলনা|\btulona\b/) && has(/\boriginal\b|\bfirst\b|\bmy (?:own )?launch\b|\bbefore\b|\bcompare (?:them|this|it|both)\b|আসল|মূল|\bashol\b|আগের|\bager\b/)) return answer(experiment
    ? { kind: "do", says: [t("Here are both launches side by side: your own and the changed one.", "দুটো উৎক্ষেপণ পাশাপাশি দেখো: তোমার নিজেরটা আর বদলানোটা।")], propose: { do: "compare_original" } }
    : { kind: "do", says: [t("Nothing is changed yet. Change the angle, the gravity or the planet first, then I compare.", "এখনো কিছু বদলাওনি। আগে কোণ, মাধ্যাকর্ষণ বা গ্রহ বদলাও, তারপর তুলনা করব।")] });
  if (has(/\breset\b|\bstart over\b|\bback to (?:my|the) (?:launch|own|start)\b|শুরু থেকে/)) return answer({ kind: "do", says: [t("Back to your own launch. What shall I change?", "আবার তোমার নিজের উৎক্ষেপণে ফিরে এলাম। কী বদলাব?")], propose: { do: "reset" } }, { last: null });
  // The search belongs to the learner. This comes before every explanation.
  if (!over && has(/\bescape speed\b|\b(?:what|which|how much) (?:is the )?(?:\S+ ){0,3}(?:speed|fast)\b.*\b(?:escape|need|enough|answer|right|next|launch)\b|\bhow fast (?:must|should|do|does|to)\b|\banswer\b|\bsolution\b|\bcross(?:ed)? out\b|\bwhich speeds?\b|\bnext (?:speed|launch)\b|\bhint\b|\bminimum\b|\bslowest\b|\benough\b|\bclose(?:r)? (?:was|am|to)\b|\bam i (?:close|near|right)\b|\bshould i\b|\b(?:is it|is the answer) (?:more|less|above|below|over|under)\b|\bescape\b.*\b(?:speed|how fast)\b.*\bhow much\b|\bspeed\b.*\bhow much\b.*\bescape\b/) && !has(/\bif\b/)) return answer({ kind: "unknown", says: [YOURS] });
  if (has(/\b(?:coding|programming|python|code) (?:challenge|problem|exercise|task|question)|\b(?:give|want|need|dao|দাও)\b.*\b(?:challenge|problem|exercise|task)\b|\bchallenge\b.*(?:dao|দাও)|\bchallenge (?:me|give)\b/)) {
    // The mission names the escape speed, so it waits until the search is over.
    const id = over && talk.last !== "angle" ? "escape-from-earth" : "kinetic-energy";
    const why = id === "escape-from-earth" ? t("Write the function that decides for any planet whether a rocket escapes. Your code then flies the ship.", "এমন ফাংশন লেখো যা যেকোনো গ্রহের জন্য বলে রকেট মুক্ত হবে কি না। তারপর তোমার কোডই যান চালাবে।") : t("Write the function for the energy of motion. It is what the push gives, and the speed must count twice.", "গতির শক্তির ফাংশন লেখো। ধাক্কা এই শক্তিই দেয়, আর এখানে বেগকে দুবার গুনতে হবে।");
    return answer({ kind: "challenge", says: [why], topic: talk.note, challenge: { id, title: id === "escape-from-earth" ? "Escape from Earth" : "Energy of a moving car", href: `/solve/${id}`, why } });
  }
  if (has(/\bmathematically\b|\b(?:show|see|with|give|the|do)\b.{0,14}\bmaths?\b|\bmaths? (?:behind|of|for)\b|\bin (?:maths|numbers|symbols)\b/)) {
    const line = { left: "push", right: "v**2 / 2", note: t("the energy for every kilogram", "প্রতি কিলোগ্রামের শক্তি") };
    return over ? explain(about("speed")!, false, { propose: { do: "show_maths" }, maths: [line, { left: "climb", right: "mu / r", note: t("what the whole way up costs", "পুরো পথে উঠতে যা লাগে") }] }) : explain(about("square")!, false, { propose: { do: "show_maths" }, maths: [line] });
  }

  // The wish
  const asksWhy = has(/\bwhy\b|\bhow come\b|\bexplain\b|\breason\b/), relates = has(/\baffect\b|\brelation\b|\bmatters?\b|\bdecides?\b/) || (has(/^(?:how|why|what|does|do|is) /) && !has(/\bif\b|\bwhat happens\b|\bwhat about\b/)), claims = has(/\b(?:right|correct|true)$|\bi think\b|মনে হ/);
  const set: Partial<Record<SkyQuantity, Change>> = {}; let took = false, loose: Change | null = null;
  if (!asksWhy && !relates && !claims) {
    const parts = s.split(/\b(?:and|but|with|ar)\b|,|আর|এবং/).map((x) => x.trim()).filter(Boolean), kinds = (x: string) => KINDS.filter(([, re]) => re.test(x)).map(([q]) => q);
    for (const p of parts.filter((x) => kinds(x).length).length > 1 ? parts : [s]) { const q = kinds(p)[0] ?? null, a = amount(p, q); if (!a) continue; if (q) (set[q] = a.change), (took ||= a.took); else loose = a.change; }
  }
  const wish = has(/\bif\b|\bwhat happens\b|\bwhat about\b|\bhow about\b|\bmake\b|\bset\b|\btry\b|\bchange\b|\bfrom\b|\blaunch\b|\bshow me\b|\bnow\b|\band\b|\bdao\b|দাও|\bsuppose\b|\bthe same\b|\ber\b|থেকে|\btheke\b/) || s.split(" ").length < 5;
  const world = !asksWhy && !relates && !claims && wish && from && (from !== "earth" || experiment?.other.world !== "earth" && experiment) ? from : undefined;
  if ((Object.keys(set).length && (wish || !took)) || world) return change(set, world, took);
  if (loose && !asksWhy) return talk.last && talk.last !== "world" ? change({ [talk.last]: loose }) : which(loose);
  if (!asksWhy && !relates && has(/\b(?:change|make|increase|reduce)\b.{0,12}\b(?:it|this|that|something)\b/)) return which({ times: 0.5 });
  if (has(/\b(?:can|let|want|may|i)\b.{0,12}\b(?:try|fly|test|do it)\b|\bmyself\b/)) return answer({ kind: "do", says: [t("Yes. Choose a speed on the scale and launch.", "হ্যাঁ। স্কেলে একটা বেগ বেছে নিয়ে উৎক্ষেপণ করো।")], propose: { do: "try_it" } });

  // "Why did it fall back?" about a launch that did not: nothing on the screen fell.
  const flown = experiment ? [experiment.mine, experiment.other] : v === null ? [] : [{ v, lean: TILT, world: "earth" as const, pull: 1 }];
  if (asksWhy && flown.length && has(/\bfall|\bfell\b|\bcome back\b|\bcame back\b|ফিরে/) && !has(/\bnot\b|\bnever\b/) && flown.every((l) => !flightOf(l).climb.bound)) return answer({ kind: "explain", says: [t("This launch did not fall back, it escaped. Its push was enough for the whole climb.", "এই উৎক্ষেপণ ফিরে আসেনি, মুক্ত হয়ে গেছে। এর ধাক্কা পুরো পথ ওঠার জন্য যথেষ্ট ছিল।")], topic: "escape" }, { note: "escape", simple: false });

  // The explanation
  const words = (x: string) => tokens(x).filter((y) => !SMALL.has(y)), mine = new Set(words(s));
  const best = notes.map((n) => {
    let points = n.about.filter((re) => re.test(s)).length * 1.5;
    for (const a of n.asked) { const theirs = new Set(words(plain(a))), both = Array.from(mine).filter((x) => theirs.has(x)).length; points = Math.max(points, n.about.filter((re) => re.test(s)).length * 1.5 + (3 * both) / (theirs.size + mine.size - both || 1)); }
    if (talk.last && WHY[talk.last] === n.id && mine.size < 5 && points > 0) points += 1;
    return { n, points };
  }).sort((a, b) => b.points - a.points)[0];
  const easy = has(/\bsimpler\b|\bnot (?:understand|get)\b|\bconfus|\blost\b/);
  const bare = Array.from(mine).filter((x) => !TALK.has(x) && !/^(?:এটা|এমন|হলো|হয়|কারণ|কি|কী)$/.test(x)).length === 0 && !/[\u0980-\u09ff]{4,}/.test(s.replace(/এটা|এমন|হলো|কারণ/g, ""));
  if ((wants || easy || asksWhy || has(/\bhow\b|\bwhat\b/)) && bare) return explain(again, easy || (Boolean(wants) && talk.simple));
  const strange = Array.from(mine).filter((x) => /^[a-z]{4,}$/.test(x) && !TALK.has(x) && !notes.some((n) => words(plain([...n.asked, n.say.en].join(" "))).includes(x))).length;
  if (from && from !== "earth" && best && best.n.id !== "world" && (asksWhy || relates)) return explain(about("world")!, easy);
  if (best && best.points >= 1.5 && strange <= 1) return explain(best.n, easy);
  return answer({ kind: "unknown", says: [NOT_HERE] });
}
const OTHER = /\bcolou?rs?\b|রঙ|\blight\b|আলো|\bsound\b|\bprobability\b|\bprice\b|\bcosts? (?:money|dollars)\b|\bmovie\b|\bvideo\b|\bmusic\b|\bastronauts?\b|\baliens?\b|\bblack holes?\b/;
const SMALL = new Set("what if is the a an does do did it that this why how my me you your i we to of in on and or so be will would can could should there here tell show for at with by not are was were has have had about than then when which who ki er ta ti eta keno what".split(" "));
const TALK = new Set("explain reason get happen happens result please again simpler understand confus confused confusing bengali english say answer it's its mean means thing part change different same".split(" ").flatMap((x) => tokens(x)));
