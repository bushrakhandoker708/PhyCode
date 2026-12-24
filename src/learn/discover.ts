/**
 * "From curiosity to code": a small index of everyday questions that a person can read, each with a checked short answer,
 * its sources, and only the activities that really exist for it. The search runs in the browser with word lists, no model.
 * Phi Diagnose is not used here: it was trained on one mission's explanations and answers no general science question.
 */
import { distance } from "../phi/glossary.ts";
import { romanised } from "../phi/language.ts";
import { tokens } from "../phi/retrieve.ts";
import { findEquation } from "./equations.ts";

export interface Source {
  title: string;
  who: string;
  href: string;
}

/** A way into a question. Only the ones that exist are listed for an entry. */
export type Way = "simple" | "visual" | "maths" | "experiment" | "code" | "bengali";
export const WAY_LABEL: Record<Way, string> = {
  simple: "Explain simply",
  visual: "Show me visually",
  maths: "Explore the mathematics",
  experiment: "Run an experiment",
  code: "Solve a coding challenge",
  bengali: "Explain in Bengali",
};

export interface Investigation {
  /** Address of its page: /why/<id>. */
  id: string;
  question: string;
  /** Two or three sentences that are true without the rest of the page. */
  answer: string;
  /** Read more: short paragraphs. */
  deeper: string[];
  /** The physics ideas, each in one line. */
  physics: { name: string; line: string }[];
  maths?: { title: string; lines: string[]; note: string };
  /** The interactive drawing on the investigation page, by name. */
  experiment?: "rain";
  /** A coding problem on /solve and why it belongs to this question. */
  challenge?: { problem: string; why: string };
  /** Existing PhyCode pages that go further. */
  more?: { title: string; href: string; why: string }[];
  sources: Source[];
  /** Questions it leads to: an id of another investigation, or a page that exists. */
  related: { q: string; id?: string; href?: string }[];
  /** Written with AI help. Not shown as checked until a Bengali speaker has read it. */
  bengali?: { answer: string; checked: false };
}

const USGS_CONDENSATION: Source = { title: "Condensation and the water cycle", who: "U.S. Geological Survey, Water Science School", href: "https://www.usgs.gov/water-science-school/science/condensation-and-water-cycle" };
const USGS_PRECIPITATION: Source = { title: "Precipitation and the water cycle", who: "U.S. Geological Survey, Water Science School", href: "https://www.usgs.gov/water-science-school/science/precipitation-and-water-cycle" };
const LAWRENCE: Source = { title: "The relationship between relative humidity and the dewpoint temperature in moist air (2005)", who: "M. G. Lawrence, Bulletin of the American Meteorological Society", href: "https://doi.org/10.1175/BAMS-86-2-225" };
const NOAA_CLOUD_BASE: Source = { title: "Measuring cumulus cloud heights while underway", who: "NOAA Voluntary Observing Ship programme", href: "https://www.vos.noaa.gov/MWL/apr_07/pmodesk.shtml" };
const ATLAS: Source = { title: "Doppler radar characteristics of precipitation at vertical incidence (1973), a fit to Gunn and Kinzer's 1949 measurements", who: "D. Atlas, R. C. Srivastava and R. S. Sekhon, Reviews of Geophysics", href: "https://doi.org/10.1029/RG011i001p00001" };
const NWS_THUNDER: Source = { title: "Understanding lightning: thunder", who: "U.S. National Weather Service", href: "https://www.weather.gov/safety/lightning-science-thunder" };

export const INVESTIGATIONS: Investigation[] = [
  {
    id: "rain",
    question: "Why does it rain?",
    answer:
      "The Sun warms seas, rivers and soil, and water evaporates into the air as invisible vapour. When moist air rises it cools, and once it is cool enough the vapour condenses on tiny specks of dust, salt or smoke into cloud droplets. Rain falls when droplets join into drops heavy enough to fall through the rising air.",
    deeper: [
      "A cloud droplet is about a hundredth of a millimetre across. It falls so slowly that rising air holds it up, which is why most of the water in a cloud never reaches the ground.",
      "Droplets grow by bumping into each other and joining, and in cold clouds by ice crystals growing at the droplets' expense. A raindrop holds the water of about a million cloud droplets.",
      "Air cools as it rises because the pressure around it drops and it expands. Air rises over mountains, along weather fronts, or when the ground heats it on a sunny day.",
    ],
    physics: [
      { name: "Evaporation", line: "Heat from the Sun turns liquid water into vapour." },
      { name: "Condensation", line: "Vapour turns back into liquid when air cools below its dew point, and gives its heat back to the air." },
      { name: "Expansion cooling", line: "Rising air meets lower pressure, expands and cools." },
      { name: "Gravity and air resistance", line: "A drop falls when its weight beats the drag of the air and the updraft." },
      { name: "Terminal velocity", line: "Drag grows with speed until it balances the weight, so a drop stops speeding up." },
    ],
    maths: {
      title: "How high the cloud base is",
      lines: [
        "Dew point (Magnus): γ = ln(RH/100) + 17.62·T / (243.12 + T), then Td = 243.12·γ / (17.62 − γ)",
        "Rising air cools about 9.8 °C per km, its dew point only about 1.8 °C per km, so they meet after about (T − Td) / 8 km.",
        "Cloud base ≈ 125 m × (T − Td)",
      ],
      note: "Estimates for a summer day's heap clouds (cumulus) made by air rising from the ground. They are not a weather forecast.",
    },
    experiment: "rain",
    challenge: {
      problem: "rainiest-week",
      why: "A rain gauge gives one number a day. Finding the wettest seven days in a row is the sliding-window idea: keep a running total, add the day that enters, take away the day that leaves.",
    },
    sources: [USGS_CONDENSATION, USGS_PRECIPITATION, LAWRENCE, NOAA_CLOUD_BASE, ATLAS],
    related: [
      { q: "Why do clouds float?", id: "clouds-float" },
      { q: "Why don't raindrops keep speeding up?", id: "raindrop-speed" },
      { q: "Why does thunder come after lightning?", id: "thunder" },
      { q: "How do I analyse rainfall data in Python?", href: "/solve/rainiest-week" },
    ],
    bengali: {
      answer:
        "সূর্যের তাপে সমুদ্র, নদী আর মাটির পানি বাষ্প হয়ে বাতাসে মেশে। আর্দ্র বাতাস ওপরে উঠলে ঠান্ডা হয়, আর যথেষ্ট ঠান্ডা হলে বাষ্প ধুলো, লবণ বা ধোঁয়ার ক্ষুদ্র কণার গায়ে জমে মেঘের ছোট ছোট ফোঁটা হয়। ফোঁটাগুলো জুড়ে যখন এত ভারী হয় যে ওপরে ওঠা বাতাস আর ধরে রাখতে পারে না, তখন বৃষ্টি পড়ে।",
      checked: false,
    },
  },
  {
    id: "clouds-float",
    question: "Why do clouds float?",
    answer:
      "Clouds do not float: their droplets are falling, just very slowly. A droplet a hundredth of a millimetre across falls only about 3 millimetres per second in still air, and air rising under the cloud is often faster than that, so the droplets stay up.",
    deeper: [
      "Drag on a tiny droplet is large compared with its weight, so it reaches its top speed almost at once and that speed is tiny.",
      "A whole cloud can weigh hundreds of tonnes, but that water is spread through a huge volume of air, as droplets that each weigh almost nothing.",
    ],
    physics: [
      { name: "Terminal velocity", line: "A small droplet's top speed is tiny because drag matters more the smaller it is." },
      { name: "Updrafts", line: "Air rising faster than the droplets fall holds them up." },
    ],
    experiment: "rain",
    sources: [USGS_PRECIPITATION],
    related: [
      { q: "Why does it rain?", id: "rain" },
      { q: "Why don't raindrops keep speeding up?", id: "raindrop-speed" },
    ],
  },
  {
    id: "raindrop-speed",
    question: "Why don't raindrops keep speeding up?",
    answer:
      "As a drop falls faster, the air pushes back harder. Soon that drag balances the drop's weight, and from then on it falls at a steady speed, its terminal velocity. Measured in still air, a 1 mm drop falls about 4 m/s and a 5 mm drop about 9 m/s.",
    deeper: [
      "Without air a drop falling from a cloud 1 km up would hit the ground at about 140 m/s. Air resistance is why rain does not hurt.",
      "Drops bigger than about 5 mm are flattened by the air and break apart, so raindrops rarely fall faster than about 9 m/s.",
    ],
    physics: [
      { name: "Air resistance", line: "Drag grows with speed." },
      { name: "Terminal velocity", line: "When drag equals weight the net force is zero, so the speed stops changing." },
    ],
    maths: {
      title: "A fit to measured fall speeds",
      lines: ["v ≈ 9.65 − 10.3·e^(−0.6·D)  (v in m/s, D the drop's diameter in mm)", "Without air: v = √(2·g·h)"],
      note: "The fit by Atlas and others (1973) to Gunn and Kinzer's measurements works for drops from about 0.6 to 5.8 mm.",
    },
    experiment: "rain",
    sources: [ATLAS],
    related: [
      { q: "Why do clouds float?", id: "clouds-float" },
      { q: "Why does it rain?", id: "rain" },
    ],
  },
  {
    id: "thunder",
    question: "Why does thunder come after lightning?",
    answer:
      "Both start at the same moment. Light reaches you almost instantly, but sound travels only about 343 m per second, so the thunder arrives later. About 3 seconds between flash and thunder means the lightning was about 1 km away.",
    deeper: [
      "Lightning heats the air in its channel so fast that the air expands with a bang. Near the strike it is a crack; far away the sound has spread out and arrives as a low rumble.",
      "If you can hear thunder, you are close enough to be struck. Go indoors.",
    ],
    physics: [
      { name: "Speed of light", line: "About 300,000 km per second: the flash arrives at once." },
      { name: "Speed of sound", line: "About 343 m per second in air at 20 °C, faster in warm air." },
    ],
    maths: { title: "How far away the lightning was", lines: ["distance ≈ 343 m/s × seconds between flash and thunder", "rule of thumb: seconds ÷ 3 = kilometres"], note: "The speed of sound changes a little with temperature." },
    sources: [NWS_THUNDER],
    related: [{ q: "Why does it rain?", id: "rain" }],
  },
];
export const investigation = (id: string) => INVESTIGATIONS.find((i) => i.id === id);

/** The ways into a question that really exist for it, in a fixed order. */
export function waysOf(item: Investigation): Way[] {
  const ways: Way[] = ["simple"];
  if (item.experiment) ways.push("experiment");
  if (item.maths) ways.push("maths");
  if (item.challenge) ways.push("code");
  if (item.bengali) ways.push("bengali");
  return ways;
}

/** Questions that existing missions, problems and labs already answer, with where to go. The page writes them as pointers, not answers. */
interface Place {
  subject: string;
  title: string;
  href: string;
  what: string;
  /** The words that bring someone here, in English, Banglish and Bengali. */
  words: string;
}
const PLACES: Place[] = [
  { subject: "escape", title: "Escape from Earth", href: "/mission/escape-from-earth", what: "Mission: find the slowest launch speed that never falls back, with binary search.", words: "escape velocity rocket leave earth gravity launch jump space orbit muktibeg মুক্তিবেগ রকেট পৃথিবী মহাকর্ষ" },
  { subject: "braking", title: "The latest moment to brake", href: "/solve/latest-brake", what: "Problem with a 3D replay: when must a driver brake so the car stops in time?", words: "car crash brake braking stop stopping distance driver reaction road accident collide gari গাড়ি দুর্ঘটনা ব্রেক থামা" },
  { subject: "sorting", title: "Detect the first collision", href: "/solve/detect-collision", what: "Problem: cars on one lane; sort them and sweep to find the first catch-up.", words: "car crash collision collide catch traffic lane sort sorting sweep first gari গাড়ি সংঘর্ষ সর্টিং সাজানো" },
  { subject: "buoyancy", title: "The lightest fluid that floats it", href: "/solve/floating-fluid", what: "Problem: binary search for the fluid density where an object floats.", words: "float floating sink ship boat buoyancy buoyant water density lighter weight archimedes jahaj vashe জাহাজ ভাসা ভাসে নৌকা পানি ঘনত্ব প্লবতা" },
  { subject: "buoyancy", title: "Buoyant force", href: "/experiment/buoyancy", what: "Laboratory: change the fluid and the volume and watch the upward push.", words: "buoyant force float sink water push up lighter feel archimedes প্লবতা" },
  { subject: "sunflower", title: "The tightest spot in a sunflower", href: "/solve/closest-seeds", what: "Problem: place seeds at the golden angle and measure how evenly they pack.", words: "sunflower seed seeds spiral golden angle fibonacci phyllotaxis flower pattern surjomukhi সূর্যমুখী বীজ সর্পিল" },
  { subject: "sunflower", title: "Mathematics in nature", href: "/experiment/nature", what: "Laboratory: the seed angle slider on a growing sunflower.", words: "sunflower spiral golden angle nature flower seeds সূর্যমুখী" },
  { subject: "orbit", title: "Gravity Lab", href: "/gravity.html", what: "Laboratory: write the force law and watch an orbit hold or collapse.", words: "orbit moon fall earth satellite planet circle collapse gravity lab chad chand চাঁদ কক্ষপথ উপগ্রহ" },
  { subject: "orbit", title: "Speed of a circular orbit", href: "/experiment/orbital-speed", what: "Laboratory equation: v = √(GM / r).", words: "orbit orbital speed circular satellite moon" },
  { subject: "gravity", title: "Gravity and distance", href: "/experiment/gravity", what: "Laboratory equation: the pull falls with the square of the distance.", words: "gravity gravitation pull attraction weight inverse square distance weaker farther mohakorsho obhikorsho মহাকর্ষ অভিকর্ষ টান আকর্ষণ ওজন" },
  { subject: "energy", title: "Kinetic energy", href: "/solve/kinetic-energy", what: "Problem and lab: E = ½ m v².", words: "kinetic energy motion moving mass shokti শক্তি গতিশক্তি" },
  { subject: "force", title: "Newton's second law", href: "/experiment/second-law", what: "Laboratory equation: a = F / m.", words: "force mass acceleration newton second law push bol বল ত্বরণ" },
  { subject: "velocity", title: "The fastest stretch of a race", href: "/solve/fastest-athlete", what: "Problem: average velocity over a window of seconds.", words: "velocity average speed runner race fastest stretch beg বেগ" },
  { subject: "projectile", title: "How far a throw goes", href: "/experiment/projectile", what: "Laboratory equation: range of a throw on flat ground.", words: "throw projectile ball angle range far" },
  { subject: "pressure", title: "Pressure under water", href: "/experiment/pressure", what: "Laboratory equation: P = ρ g h.", words: "pressure water deep depth diver chap চাপ" },
  { subject: "momentum", title: "Momentum", href: "/experiment/momentum", what: "Laboratory equation: p = m v.", words: "momentum mass velocity collision ভরবেগ" },
  { subject: "free-fall", title: "How long a fall takes", href: "/solve/fall-time", what: "Problem: the time for something dropped to reach the ground.", words: "fall falling drop dropped free fall time ground height pore পড়া পড়ে পতন মুক্ত উচ্চতা মাটি" },
  { subject: "sliding-window", title: "The rainiest week", href: "/solve/rainiest-week", what: "Problem: the largest rainfall over k days in a row, with a sliding window.", words: "sliding window rainfall rain maximum seven consecutive days week total running sum subarray স্লাইডিং উইন্ডো টানা দিন সর্বোচ্চ" },
  { subject: "sliding-window", title: "The fastest stretch of a race", href: "/solve/fastest-athlete", what: "Problem: the best average speed over any k seconds.", words: "sliding window consecutive window subarray k" },
  { subject: "binary-search", title: "Escape from Earth", href: "/mission/escape-from-earth", what: "Mission: binary search for the slowest speed that escapes.", words: "binary search halve interval low high mid bisection বাইনারি সার্চ অর্ধেক" },
  { subject: "dijkstra", title: "The Last Signal", href: "/mission/last-signal", what: "Mission: guide a rover with Dijkstra and A*, least energy path.", words: "dijkstra shortest path route gps map graph rover least energy navigation ডাইক্সট্রা সবচেয়ে ছোট পথ রাস্তা মানচিত্র গ্রাফ" },
  { subject: "a-star", title: "The Last Signal", href: "/mission/last-signal", what: "Mission: A* search on the same map, with a heuristic.", words: "a* astar star heuristic route path gps" },
  { subject: "bfs", title: "Flooded station", href: "/solve/flooded-station", what: "Problem: breadth-first search through a grid.", words: "bfs breadth first search grid flood queue" },
  { subject: "dp", title: "Fuel planning", href: "/solve/fuel-planning", what: "Problem: dynamic programming.", words: "dynamic programming dp memo table fuel" },
  { subject: "return", title: "Why is my code wrong?", href: "/practice/debug", what: "Tool: paste a Python function and see where it goes wrong.", words: "return none function python print wrong error bug debug code result" },
  { subject: "rain", title: "Why does it rain?", href: "/why/rain", what: "", words: "" },
];

/** Words, with their Banglish and Bengali forms, that bring a person to each investigation. Kept short on purpose: each one must be about the question. */
const ASKED: Record<string, string> = {
  rain: "rain rains raining rainy rainfall shower precipitation drizzle monsoon brishti bristi bishti বৃষ্টি বর্ষা বৃষ্টিপাত",
  "clouds-float": "cloud clouds float floating stay up hold megh মেঘ ভাসে",
  "raindrop-speed": "raindrop raindrops drop drops terminal hurt fonta ফোঁটা",
  thunder: "thunder lightning flash sound after before delay later hear storm boom bojro bajpakhi বজ্র বজ্রপাত বিদ্যুৎ চমকানো",
};

interface Entry {
  subject: string;
  answer?: Investigation;
  place?: Place;
  vocab: string[];
}
const entries: Entry[] = [
  ...INVESTIGATIONS.map((i) => ({ subject: i.id === "rain" ? "rain" : i.id, answer: i, vocab: tokens(ASKED[i.id]) })),
  ...PLACES.filter((p) => p.words).map((p) => ({ subject: p.subject, place: p, vocab: tokens(`${p.words} ${p.title}`) })),
];
const vocabulary = new Set(entries.flatMap((e) => e.vocab));
/** How many entries use a word: a rare word says more about the question. */
const used = new Map<string, number>();
for (const e of entries) for (const w of Array.from(new Set(e.vocab))) used.set(w, (used.get(w) ?? 0) + 1);
// A word that no entry uses counts less than a rare known word: it may be an everyday word around the subject, or a subject PhyCode lacks.
const UNKNOWN_WEIGHT = 0.6 * Math.log(1 + (entries.length + 1) * 2);
const weight = (w: string) => (used.has(w) ? Math.log(1 + (entries.length + 1) / used.get(w)!) : UNKNOWN_WEIGHT);

/** How a Romanised word sounds: brishti, bristi and brsti are the same. */
const skeleton = (w: string) =>
  w.replace(/sh/g, "s").replace(/bh|v/g, "b").replace(/ph/g, "f").replace(/dh/g, "d").replace(/th/g, "t").replace(/kh/g, "k").replace(/gh/g, "g").replace(/jh|z/g, "j").replace(/(.)\1+/g, "$1").replace(/(?!^)[aeiouy]/g, "");
// Everyday words that are one letter away from a word in the index. They are never "repaired" into it.
const ORDINARY = new Set("plant plants planted need come came keep kept dont up down cone code cold blue red green yellow black white brown grey gray pink blew bale bell bill bowl boil blow glow flow slow show snow know now how car care cure core cool coal colour color sky ski oil price today time timetable tame name game same came gone done dine dose rose rise raise race rice nice ice train brain grain drain main pain gain vain ran run ring ride rate raid rail plain chain flat boat coat goat flood blood floor flour float sing sink think link line fine find mine nine wind kind mind hind earn learn heard herd word world cord card core more sore bore wore store spot shot shop ship sheep slip slap seed need feed weed speed spend send sand band hand land bend fall full tall wall ball call hall mall cell sell tell well bell hell".split(" "));

function fix(w: string): string | null {
  if (vocabulary.has(w)) return w;
  if (/[\u0980-\u09FF]/.test(w) || /\d/.test(w) || ORDINARY.has(w) || w.length < 4) return null;
  const most = w.length >= 8 ? 2 : 1;
  let best: string | null = null;
  let least = most + 1;
  let tie = false;
  for (const known of Array.from(vocabulary)) {
    if (known[0] !== w[0] || Math.abs(known.length - w.length) > most || /[\u0980-\u09FF]/.test(known)) continue;
    const d = distance(w, known);
    if (d < least) [best, least, tie] = [known, d, false];
    else if (d === least) tie = true;
  }
  if (best && !tie) return best;
  const sound = skeleton(w);
  const alike = Array.from(vocabulary).filter((known) => known.length >= 4 && skeleton(known) === sound);
  // Words that sound alike and are forms of one word, like "rain" and "rainy", decide together.
  const root = alike.sort((a, b) => a.length - b.length)[0];
  return root && alike.every((known) => known.startsWith(root)) ? root : null;
}

export interface Found {
  /** True when the first result is shown as the answer. */
  sure: boolean;
  /** The answer, when there is one. */
  answer?: Investigation;
  /** Pages that exist, best first, each with its subject. */
  places: { subject: string; title: string; href: string; what: string }[];
  /** Words of the question that PhyCode does not know, for an honest "I have no answer" message. */
  unknown: string[];
  /** The words that were read differently, as "rane → rain". */
  heard: string[];
  /** When nothing explains enough of the question: the nearest page, which the search page offers as "this may help", never as the answer. */
  maybe?: { subject: string; title: string; href: string; what: string };
}

/** How much of the question an entry must explain before the page shows it as the answer. */
const ENOUGH = 0.6;
/** Below ENOUGH but above this, the nearest page is offered with the words "this may help". */
const MAYBE = 0.3;

// Question words and endings that the shared word lists keep.
const EXTRA_STOP = new Set("dont keep up dos doe doesn don didn isn aren can t s d ll ve re onto find happen happens happening keno kano hoy hoi kore keno ki kivabe kemne".split(" "));

const EQUATION_SUBJECT: Record<string, string> = { "kinetic-energy": "energy", "second-law": "force", gravity: "gravity", attraction: "gravity", "orbital-speed": "orbit", velocity: "velocity", displacement: "velocity", momentum: "momentum", projectile: "projectile", pressure: "pressure", buoyancy: "buoyancy" };

export function discover(question: string): Found {
  const text = question.normalize("NFC").replace(/[\u200c\u200d]/g, "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).slice(0, 200);
  const equation = /[=^]/.test(text) ? findEquation(text) : null;
  if (equation?.kind === "match") {
    const subject = EQUATION_SUBJECT[equation.equation.id] ?? equation.equation.id;
    return { sure: true, places: [{ subject, title: equation.equation.title, href: `/experiment/${equation.equation.id}`, what: equation.equation.about }], unknown: [], heard: [] };
  }
  const english = romanised(text);
  // Banglish is read as the English it stands for; Bengali script and the words it does not know stay as they are.
  const asked = Array.from(new Set(tokens(english.is ? `${english.english} ${text.match(/[\u0980-\u09FF]+/g)?.join(" ") ?? ""}` : text))).filter((w) => !EXTRA_STOP.has(w));
  const heard: string[] = [];
  const read = asked.map((w) => {
    const known = fix(w);
    if (known && known !== w) heard.push(`${w} → ${known}`);
    return { w, known };
  });
  // Banglish words that were read as English stand for the same thing: count each meaning once.
  const meant = Array.from(new Map(read.map((r) => [r.known ?? r.w, r])).values());
  const total = meant.reduce((sum, r) => sum + weight(r.known ?? r.w), 0);
  const scored = entries
    .map((e) => {
      const hit = meant.filter((r) => r.known && e.vocab.includes(r.known));
      return { e, cover: total ? hit.reduce((sum, r) => sum + weight(r.known!), 0) / total : 0, hits: hit.length };
    })
    .filter((s) => s.hits > 0)
    // An answer beats a pointer that explains the same share of the question.
    // An answer beats a pointer that explains the same share; then the narrower entry, whose words are more about this one idea.
    .sort((a, b) => b.cover - a.cover || Number(Boolean(b.e.answer)) - Number(Boolean(a.e.answer)) || a.e.vocab.length - b.e.vocab.length);
  const top = scored[0];
  const places = scored
    .map(({ e }) => (e.answer ? { subject: e.subject, title: e.answer.question, href: `/why/${e.answer.id}`, what: e.answer.answer } : { subject: e.subject, title: e.place!.title, href: e.place!.href, what: e.place!.what }))
    .filter((p, i, all) => all.findIndex((q) => q.href === p.href) === i)
    .slice(0, 6);
  const sure = Boolean(top && top.cover >= ENOUGH);
  return { sure, answer: sure ? top.e.answer : undefined, maybe: !sure && top && top.cover >= MAYBE ? places[0] : undefined, places, unknown: meant.filter((r) => !r.known).map((r) => r.w), heard };
}

/** For tests/search/score.mjs: whether the page shows an answer, and the subjects of the results in order. */
export function probe(question: string): { sure: boolean; subjects: string[] } {
  const found = discover(question);
  return { sure: found.sure, subjects: Array.from(new Set(found.places.map((p) => p.subject))) };
}
