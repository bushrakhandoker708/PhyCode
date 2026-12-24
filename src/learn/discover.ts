/**
 * "From curiosity to code": finds what PhyCode has on a question. It runs in the browser with word lists and written frames, no model.
 * A frame says which ideas a question must hold before an answer fits it. So a page that shares only a word with the question is
 * offered as "this may help", and a question about something else is told honestly that there is no answer.
 * Phi Diagnose is not used here: it was trained on one mission's explanations and answers no general science question.
 */
import { EVERYDAY, subjectById } from "../phi/registry.ts";
import { ANSWERS, type WrittenId } from "./answers.ts";
import { findEquation } from "./equations.ts";
import { INVESTIGATIONS, investigation, type Investigation } from "./investigations.ts";
import { read, type Idea } from "./words.ts";
export * from "./investigations.ts";

/** Questions that existing missions, problems and labs already answer, with where to go. The page writes them as pointers, not answers. */
interface Place {
  subject: string;
  title: string;
  href: string;
  what: string;
}
const PLACES: Place[] = [
  { subject: "escape", title: "Escape from Earth", href: "/mission/escape-from-earth", what: "Mission: find the slowest launch speed that never falls back, with binary search." },
  { subject: "braking", title: "The latest moment to brake", href: "/solve/latest-brake", what: "Problem with a 3D replay: when must a driver brake so the car stops in time?" },
  { subject: "sorting", title: "Detect the first collision", href: "/solve/detect-collision", what: "Problem: cars on one lane; sort them and sweep to find the first catch-up." },
  { subject: "buoyancy", title: "The lightest fluid that floats it", href: "/solve/floating-fluid", what: "Problem: binary search for the fluid density where an object floats." },
  { subject: "buoyancy", title: "Buoyant force", href: "/experiment/buoyancy", what: "Laboratory: change the fluid and the volume and watch the upward push." },
  { subject: "sunflower", title: "The tightest spot in a sunflower", href: "/solve/closest-seeds", what: "Problem: place seeds at the golden angle and measure how evenly they pack." },
  { subject: "sunflower", title: "Mathematics in nature", href: "/experiment/nature", what: "Laboratory: the seed angle slider on a growing sunflower." },
  { subject: "orbit", title: "Gravity Lab", href: "/gravity.html", what: "Laboratory: write the force law and watch an orbit hold or collapse." },
  { subject: "orbit", title: "Speed of a circular orbit", href: "/experiment/orbital-speed", what: "Laboratory equation: v = √(GM / r)." },
  { subject: "gravity", title: "Gravity and distance", href: "/experiment/gravity", what: "Laboratory equation: the pull falls with the square of the distance." },
  { subject: "energy", title: "Kinetic energy", href: "/solve/kinetic-energy", what: "Problem and lab: E = ½ m v²." },
  { subject: "force", title: "Newton's second law", href: "/experiment/second-law", what: "Laboratory equation: a = F / m." },
  { subject: "velocity", title: "The fastest stretch of a race", href: "/solve/fastest-athlete", what: "Problem: average velocity over a window of seconds." },
  { subject: "projectile", title: "How far a throw goes", href: "/experiment/projectile", what: "Laboratory equation: range of a throw on flat ground." },
  { subject: "pressure", title: "Pressure under water", href: "/experiment/pressure", what: "Laboratory equation: P = ρ g h." },
  { subject: "momentum", title: "Momentum", href: "/experiment/momentum", what: "Laboratory equation: p = m v." },
  { subject: "free-fall", title: "How long a fall takes", href: "/solve/fall-time", what: "Problem: the time for something dropped to reach the ground." },
  { subject: "sliding-window", title: "The rainiest week", href: "/solve/rainiest-week", what: "Problem: the largest rainfall over k days in a row, with a sliding window." },
  { subject: "sliding-window", title: "The fastest stretch of a race", href: "/solve/fastest-athlete", what: "Problem: the best average speed over any k seconds." },
  { subject: "binary-search", title: "Escape from Earth", href: "/mission/escape-from-earth", what: "Mission: binary search for the slowest speed that escapes." },
  { subject: "dijkstra", title: "The Last Signal", href: "/mission/last-signal", what: "Mission: guide a rover with Dijkstra and A*, least energy path." },
  { subject: "a-star", title: "The Last Signal", href: "/mission/last-signal", what: "Mission: A* search on the same map, with a heuristic." },
  { subject: "bfs", title: "Flooded station", href: "/solve/flooded-station", what: "Problem: breadth-first search through a grid." },
  { subject: "dp", title: "Fuel planning", href: "/solve/fuel-planning", what: "Problem: dynamic programming." },
  { subject: "big-o", title: "One car was easy, what about 1,000?", href: "/solve/thousand-cars", what: "Problem: the same calculation for a long list of cars." },
  { subject: "loops", title: "One car was easy, what about 1,000?", href: "/solve/thousand-cars", what: "Problem: go through a list of cars with a loop." },
  { subject: "order", title: "Why is my code wrong?", href: "/practice/debug?model=gravity", what: "Tool: test a formula in Python and see where the order of calculation goes wrong." },
  { subject: "event-simulation", title: "Billiard balls in a line", href: "/solve/billiard-line", what: "Problem: collisions on a line." },
  { subject: "return", title: "Why is my code wrong?", href: "/practice/debug", what: "Tool: paste a Python function and see where it goes wrong." },
];


/** A short checked explanation that is written somewhere in PhyCode, and where it comes from. */
export interface Explained {
  title: string;
  text: string;
  /** The page it stands on, or null for Phi's own word list. */
  href: string | null;
  /** False: it explains the subject, not exactly what was asked. The page says so. */
  exact: boolean;
}
interface Frame {
  subject: string;
  /** The question holds all ideas of one of these groups. */
  when: Idea[][];
  /** Ideas that fit this frame but are not enough for it. */
  also: Idea[];
  /** The answer: an investigation, one of Phi's checked everyday answers (by the start of its question), or the meaning of a subject. */
  why?: string;
  /** One of the written answers in answers.ts. */
  text?: WrittenId;
  everyday?: string;
  term?: string;
}
const f = (subject: string, when: string, also = "", answer: Pick<Frame, "why" | "text" | "everyday" | "term"> = {}): Frame => ({ subject, when: when.split("|").map((group) => group.trim().split(" ")), also: also.split(" ").filter(Boolean), ...answer });
const FRAMES: Frame[] = [
  f("rain", "RAIN | CLOUD WATER | CLOUD WATER FALL | WATER FALL SKY | WATER SKY | CLOUD DROP | CLOUD DROP WATER | VAPOUR", "WATER CLOUD DROP FALL VAPOUR AIR EARTH SPACE STAY LEAVE STOP SKY RAIN", { why: "rain" }),
  f("clouds-float", "CLOUD FLOAT | CLOUD STAY | CLOUD FALL | CLOUD FLOAT FALL | CLOUD STAY SKY | CLOUD FALL SKY", "AIR HEAVY WATER DROP THING STAY FLOAT FALL EARTH SKY DEEP", { why: "clouds-float" }),
  f("raindrop-speed", "RAIN SPEED | RAIN TERMINAL | DROP SPEED | DROP TERMINAL", "FALL CLOUD AIR DROP RAIN STOP FARTHEST", { why: "raindrop-speed" }),
  f("thunder", "THUNDER | LIGHTNING SOUND | LIGHTNING AFTER | LIGHTNING", "LIGHTNING SOUND AFTER DISTANCE FARTHEST SPEED THUNDER CLOUD", { why: "thunder" }),

  f("escape", "ESCAPEV | ESCAPEV SPEED", "EARTH ROCKET SPEED GRAVITY PLANET MOON LAUNCH LEAVE MASS HEAVY MOST SHORTEST", { term: "escape velocity" }),
  f("escape", "ROCKET LEAVE | EARTH LEAVE | EARTH LAUNCH | ROCKET SPEED | ROCKET EARTH | SPEED LEAVE EARTH | GRAVITY LEAVE | SPEED FALL LAUNCH | LEAVE PLANET", "SPEED GRAVITY EARTH PLANET SPACE LAUNCH MOST SHORTEST HEAVY MASS FALL DISTANCE MOVING PULL HARDER ROCKET", { term: "escape velocity" }),
  f("force", "ROCKET SPACE PUSH | ROCKET AIR | ROCKET FLYING", "MOVING SPACE PUSH", { everyday: "how does a rocket fly" }),

  f("braking", "BRAKE | CAR STOP | CAR DISTANCE STOP | STOP DISTANCE | CAR WALL | BRAKE WALL", "SPEED DISTANCE ROAD WALL CRASH CAR STOP HEAVY MOVING AFTER BRAKE MOST SHORTEST FARTHEST HARDER", { text: "stopping-distance" }),
  f("braking", "CAR DOUBLE | BRAKE DOUBLE | STOP DOUBLE | CAR SPEED DANGER | DOUBLE SPEED DANGER | DOUBLE SPEED DISTANCE", "SPEED ENERGY DISTANCE STOP BRAKE CAR KINETIC DANGER MOVING", { everyday: "if i double the speed" }),
  f("braking", "WET BRAKE | WET ROAD STOP | WET CAR | WET ROAD", "DISTANCE STOP CAR ROAD BRAKE SPEED", { text: "wet-road" }),
  f("braking", "CAR CRASH | CAR CRASH STOP", "SPEED ROAD STOP BRAKE CRASH WALL", { text: "stopping-distance" }),
  f("sorting", "SORT | CRASH SORT | CAR CRASH AFTER", "LIST CAR CRASH ALGO SORTED AFTER", { text: "sorting" }),

  f("buoyancy", "FLOAT | SINK | FLOAT SINK | FLOAT THING", "WATER THING HEAVY LIGHTW STONE WOOD DENSITY LIGHTER ARCHIMEDES STAY FALL FORCE PUSH MASS WEIGHT SHIP", { text: "float-sink" }),
  f("buoyancy", "ARCHIMEDES | SHIP WATER", "FLOAT WATER SHIP FORCE", { term: "buoyancy" }),
  f("buoyancy", "SHIP FLOAT | SHIP SINK | STEEL FLOAT | STEEL SINK | SHIP HEAVY", "WATER HEAVY STEEL SHIP STONE FLOAT SINK MASS WEIGHT LIST DEEP", { everyday: "why do boats ships" }),
  f("buoyancy", "ICE FLOAT | ICE WATER | ICE SINK | WOOD FLOAT", "WATER STAY FLOAT ICE", { everyday: "why does ice float" }),
  f("buoyancy", "SALT FLOAT | SALT WATER FLOAT", "WATER", { everyday: "why is it easier to float in salt" }),
  f("buoyancy", "OIL FLOAT | OIL WATER", "WATER FLOAT DENSITY STAY", { everyday: "why does oil float" }),
  f("buoyancy", "BALLOON | BALLOON FLOAT", "AIR STAY FLOAT NOTHERE LIGHTW LIGHTER HEAVY", { everyday: "why does a helium balloon" }),
  f("buoyancy", "WATER LIGHTER FEEL | WATER LIGHTER | WATER LIGHTW FEEL | WATER WEIGHT", "HEAVY PUSH FEEL LIGHTW LIGHTER DEEP", { everyday: "why do i feel lighter" }),
  f("density", "DENSITY", "MASS WATER THING", { term: "density" }),

  f("sunflower", "SUNFLOWER | SEED SPIRAL | SEED PATTERN | GOLDEN | SEED ANGLE | PLANT SPIRAL | PLANT PATTERN", "SEED SPIRAL GOLDEN ANGLE PLANT PATTERN THING ORBIT ALGO", { text: "sunflower" }),

  f("orbit", "MOON FALL | MOON STAY | MOON CRASH", "EARTH ORBIT GRAVITY STAY SPACE FALL PULL", { everyday: "why does the moon not fall" }),
  f("orbit", "ORBIT COLLAPSE | SATELLITE COLLAPSE", "FALL EARTH PLANET SPEED ALGO CRASH GRAVITY", { everyday: "why does my orbit collapse" }),
  f("orbit", "ORBIT | ORBIT EARTH | ORBIT MOON | ORBIT SATELLITE | SATELLITE FALL | SATELLITE STAY | SATELLITE | ORBIT SPACE | ORBIT PLANET", "EARTH GRAVITY MOON SPACE FALL STAY SPEED PULL THING ORBIT SATELLITE", { term: "orbits" }),
  f("orbit", "ORBIT SUN | PLANET SUN | EARTH SUN", "ORBIT EARTH GRAVITY PLANET FALL STAY PULL", { everyday: "what keeps planets going" }),
  f("orbit", "KEPLER | PLANET SUN SPEED | ORBIT SPEED | SATELLITE SPEED | PLANET SPEED DISTANCE", "DISTANCE ORBIT SUN PLANET SATELLITE EARTH", { everyday: "why does orbital speed change" }),
  f("orbit", "ASTRONAUT | ASTRONAUT FLOAT | SATELLITE FLOAT | SPACE FLOAT", "FLOAT SPACE SATELLITE GRAVITY ORBIT EARTH PULL FALL FEEL", { everyday: "why do astronauts float" }),

  f("gravity", "GRAVITY PLANET | GRAVITY MOON | PULL MOON | PULL PLANET", "EARTH PULL FORCE GRAVITY THING MASS WEIGHT", { text: "planet-gravity" }),
  f("gravity", "GRAVITY | PULL EARTH", "EARTH PULL FORCE PLANET MOON THING SPACE MASS STAY", { term: "gravitation" }),
  f("gravity", "GRAVITY DISTANCE | PULL DISTANCE | GRAVITY DOUBLE", "EARTH FALL PULL FORCE DOUBLE GRAVITY SPACE LEAVE MOST", { everyday: "why does gravity get weaker" }),
  f("gravity", "MOON WEIGHT | PLANET WEIGHT | MOON GRAVITY WEIGHT | MOON HEAVY | MOON LIGHTER | MOON LIGHTW FEEL", "EARTH GRAVITY LIGHTER MASS SHORTEST LIGHTW FEEL", { everyday: "why do i weigh less on the moon" }),
  f("free-fall", "HEAVY FALL | FEATHER | FEATHER FALL | FALL THING SPEED | HEAVY LIGHTW FALL | THROW FALL AFTER", "THING LIGHTW SPEED EARTH AIR MOON STONE AFTER GRAVITY MASS FEATHER", { everyday: "does a heavy stone rock" }),
  f("free-fall", "FALL THING | FALL AFTER | FALL STONE | FALL", "EARTH GRAVITY AFTER SPEED DISTANCE PULL", { term: "gravitation" }),

  f("energy", "KINETIC | ENERGY SPEED | ENERGY MOVING", "ENERGY SPEED MASS MOVING THING DOUBLE CAR HEAVY DANGER BALL", { term: "energy" }),
  f("force", "NEWTON | FORCE MASS | FORCE ACCEL | MASS ACCEL | ACCEL | FORCE THING | PUSH THING | FORCE", "MASS FORCE ACCEL THING HEAVY SPEED PUSH MOVING", { term: "newton" }),
  f("force", "PUSH HEAVY | PUSH HARDER | PUSH CART | PUSH CAR | HEAVY MOVING | THING HEAVY SPEED", "HARDER CART CAR HEAVY LIGHTW THING FORCE MASS SPEED MOVING LIGHTER", { everyday: "why does a full trolley" }),
  f("velocity", "RACE | RACE SPEED | VELOCITY", "SPEED DISTANCE MOST FARTHEST DIRECTION", { term: "velocity" }),

  f("projectile", "THROW DISTANCE | BALL DISTANCE | THROW EQUATION | BALL THROW DISTANCE | PROJECTILE DISTANCE", "BALL ANGLE FARTHEST DISTANCE MOST THROW MOVING THING FORCE SPEED EQUATION", { text: "throw-distance" }),
  f("projectile", "PROJECTILE | THROW | THROW ANGLE | BALL ANGLE", "BALL ANGLE FARTHEST DISTANCE MOST THROW MOVING THING FORCE SPEED", { everyday: "which angle throw ball" }),

  f("pressure", "PRESSURE WATER | PRESSURE DEEP | PRESSURE WATER DEEP | WATER PUSH DEEP", "WATER DEEP HEAVY THING FEEL FORCE STAY WEIGHT DISTANCE MOST HARDER PUSH", { text: "depth-pressure" }),
  f("pressure", "PRESSURE | PRESSURE WATER | PRESSURE DEEP | WATER DEEP THING | WATER DEEP HEAVY | WATER DEEP FEEL", "WATER DEEP HEAVY THING FEEL FORCE STAY WEIGHT DISTANCE MOST", { term: "pressure" }),
  f("pressure", "EAR WATER | EAR DEEP | EAR PRESSURE", "WATER DEEP TERMINAL PRESSURE FEEL", { everyday: "why do my ears hurt" }),

  f("momentum", "MOMENTUM CRASH | BALL CRASH | BILLIARD | BILLIARD CRASH | THING CRASH | CRASH | MOMENTUM KEEP", "CRASH BALL THING MASS SPEED STOP CAR EVENT FORCE", { text: "collision" }),
  f("momentum", "MOMENTUM", "CRASH BALL THING MASS SPEED STOP CAR EVENT FORCE", { term: "momentum" }),
  f("momentum", "AIRBAG", "CRASH CAR STOP", { everyday: "why do airbags" }),
  f("momentum", "RECOIL", "PUSH MOVING", { everyday: "why does a gun recoil" }),
  f("event-simulation", "QUEUE | EVENT CRASH | EVENT BALL", "CRASH BALL ALGO SORT AFTER", { term: "priority queue" }),

  f("binary-search", "BINSEARCH | BINSEARCH LOOP | SEARCH SORTED | SEARCH HALF | HALF ALGO | GUESS LIST | GUESS SHORTEST | HALF BIGO | HALF LIST", "LIST SEARCH SORTED ALGO SPEED SHORTEST HALF THING STOP LOOP", { term: "binary search" }),
  f("sliding-window", "WINDOW | CONSEC SUM | CONSEC MOST | DAYS SUM | DAYS MOST | RAIN DAYS MOST | CONSEC DAYS", "MOST SUM LIST ALGO DAYS RAIN SEARCH CONSEC WINDOW FARTHEST", { text: "sliding-window" }),
  f("dijkstra", "DIJKSTRA | ROUTE SHORTEST | ROUTE COST | ROUTE MAP | ROUTE SEARCH | ROUTE DISTANCE | ROVER ROUTE", "MAP ROAD SHORTEST COST SEARCH ALGO DISTANCE SPEED ROVER MOST DIFFERENT GRID WALL FARTHEST SPACE EARTH", { text: "dijkstra" }),
  f("a-star", "ASTAR", "ROUTE SEARCH MAP ALGO SHORTEST GRID", { text: "a-star" }),
  f("bfs", "BFS | GRID | GRID SEARCH | GRID LEVEL | LEVEL SEARCH | GRID ALGO | LEVEL ALGO | ROVER ALGO", "LEVEL SEARCH MAP ALGO ROUTE GRID ROVER DFS WALL", { text: "bfs" }),
  f("dp", "DP", "ALGO COST", { text: "dp" }),
  f("return", "RETURN | NONE | RETURN NONE | RETURN FUNCTION", "FUNCTION ALGO NONE RETURN", { everyday: "my function returns none" }),
  f("return", "PRINT RETURN", "FUNCTION ALGO DIRECTION", { everyday: "what is the difference between print" }),
  f("order", "ORDER", "ALGO", { term: "expressions" }),
  f("loops", "LOOP | LOOP LIST | LOOP ALGO", "LIST ALGO STOP FUNCTION", { text: "loops" }),
  f("big-o", "BIGO", "ALGO SEARCH SPEED", { term: "big o" }),
];
const EQUATION_SUBJECT: Record<string, string> = { "kinetic-energy": "energy", "second-law": "force", gravity: "gravity", attraction: "gravity", "orbital-speed": "orbit", velocity: "velocity", displacement: "velocity", momentum: "momentum", projectile: "projectile", pressure: "pressure", buoyancy: "buoyancy" };

/** Forms that people type for ideas without an equation page of their own. Spaces, ** and ² are read alike. */
const WRITTEN: [RegExp, string][] = [[/^(v=)?(sqrt|√)\(?2\*?g\*?m\/r\)?$/, "escape"], [/^(d=|s=)?v\^2\/\(?2\*?a\)?$/, "braking"]];
const writtenAs = (text: string) => { const plain = text.toLowerCase().replace(/\s+/g, "").replace(/\*\*/g, "^").replace(/²/g, "^2"); return WRITTEN.find(([form]) => form.test(plain))?.[1]; };

/** Rare ideas say more about a question than common ones. */
const used = new Map<Idea, number>();
for (const frame of FRAMES) for (const idea of Array.from(new Set(frame.when.flat()))) used.set(idea, (used.get(idea) ?? 0) + 1);
const weight = (idea: Idea) => Math.log(1 + FRAMES.length / (used.get(idea) ?? 1.5));
/** A word that stands in no list may be a subject PhyCode lacks, or an everyday word around the question. */
// Chosen on tests/search/dev*.txt: more careful than the setting with the most answers.
export const LIMITS = { unknown: 1.6, enough: 0.55, maybe: 0.3, apart: 0.12 };

export interface Found {
  /** True when the first result is shown as the answer. */
  sure: boolean;
  /** The investigation that answers it, when there is one. */
  answer?: Investigation;
  /** A checked explanation from elsewhere in PhyCode that answers it. Only together with sure. */
  explained?: Explained;
  /** Pages that exist, best first, each with its subject. */
  places: { subject: string; title: string; href: string; what: string }[];
  /** Words of the question that PhyCode does not know, for an honest "I have no answer" message. */
  unknown: string[];
  /** The words that were read differently, as "rane → rain". */
  heard: string[];
  /** When nothing explains enough of the question: the nearest page, which the search page offers as "this may help", never as the answer. */
  maybe?: { subject: string; title: string; href: string; what: string };
  /** Two subjects fit equally well: the page asks which one is meant. */
  choices?: { subject: string; title: string; href: string }[];
}

const pagesOf = (subject: string) => {
  const own = INVESTIGATIONS.filter(({ id }) => id === subject).map((i) => ({ subject, title: i.question, href: `/why/${i.id}`, what: i.answer }));
  return [...own, ...PLACES.filter((place) => place.subject === subject)];
};
const everyday = (start: string) => EVERYDAY.find(({ ask }) => ask.startsWith(start));
export function explanationOf(frame: Pick<Frame, "text" | "everyday" | "term">): Explained | undefined {
  if (frame.text) return { ...ANSWERS[frame.text], exact: true };
  const written = frame.everyday ? everyday(frame.everyday) : undefined;
  const subject = subjectById(written?.id ?? frame.term ?? "");
  if (!subject) return undefined;
  return { title: subject.name.en, text: written ? written.say.en : subject.what.en, href: subject.home?.href ?? null, exact: Boolean(written) };
}
/** For the test: every answer that a frame names exists. */
export const missingAnswers = () => FRAMES.filter((frame) => (frame.why && !investigation(frame.why)) || (frame.everyday && !everyday(frame.everyday)) || (frame.term && !subjectById(frame.term)) || (frame.text && !ANSWERS[frame.text])).map((frame) => frame.why ?? frame.everyday ?? frame.term);

export function rank(question: string) {
  const { ideas, unknown, heard } = read(question);
  const all = ideas.filter((idea) => idea !== "OUTSIDE").reduce((sum, idea) => sum + weight(idea), 0) + unknown.length * LIMITS.unknown;
  const list = FRAMES.map((frame) => {
    const groups = frame.when.filter((group) => group.every((idea) => ideas.includes(idea)));
    const best = groups.map((group) => group.reduce((sum, idea) => sum + weight(idea), 0)).sort((a, b) => b - a)[0] ?? 0;
    const fits = new Set([...frame.when.flat(), ...frame.also]);
    const near = ideas.filter((idea) => fits.has(idea)).reduce((sum, idea) => sum + weight(idea), 0);
    const strange = ideas.includes("NOTHERE") && !fits.has("NOTHERE");
    return { frame, whole: groups.length > 0, cover: all ? near / all : 0, shared: ideas.filter((idea) => fits.has(idea)).length, score: all ? (best + 0.5 * near) / all : 0, strange };
  }).filter(({ cover }) => cover > 0).sort((a, b) => Number(b.whole) - Number(a.whole) || b.score - a.score);
  return { ideas, unknown, heard, list };
}

export function discover(question: string): Found {
  const text = question.normalize("NFC").replace(/[\u200c\u200d]/g, "").replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).slice(0, 200);
  const written = writtenAs(text);
  if (written) return { sure: true, places: pagesOf(written), unknown: [], heard: [], explained: explanationOf(FRAMES.find((frame) => frame.subject === written)!) };
  const equation = /[=^]/.test(text) ? findEquation(text) : null;
  if (equation?.kind === "match") {
    const subject = EQUATION_SUBJECT[equation.equation.id] ?? equation.equation.id;
    return { sure: true, places: [{ subject, title: equation.equation.title, href: `/experiment/${equation.equation.id}`, what: equation.equation.about }], unknown: [], heard: [] };
  }
  const { ideas, unknown, heard, list } = rank(text);
  const places = list.flatMap(({ frame }) => pagesOf(frame.subject)).filter((p, i, all) => all.findIndex((q) => q.href === p.href && q.subject === p.subject) === i).slice(0, 6);
  const outside = ideas.includes("OUTSIDE");
  const top = list[0];
  if (!top || outside) return { sure: false, places: outside ? [] : places, unknown, heard };
  const sure = top.whole && !top.strange && top.cover >= LIMITS.enough;
  const rival = list.find(({ frame, whole }) => whole && frame.subject !== top.frame.subject);
  const between = sure && rival && !rival.strange && top.score - rival.score < LIMITS.apart * top.score;
  const choices = between ? [top, rival!].flatMap(({ frame }) => pagesOf(frame.subject).slice(0, 1)).map(({ subject, title, href }) => ({ subject, title, href })) : [];
  return {
    sure, answer: sure && top.frame.why ? investigation(top.frame.why) : undefined, explained: sure && !top.frame.why ? explanationOf(top.frame) : undefined,
    maybe: !sure && !top.strange && top.cover >= LIMITS.maybe && (top.whole || top.shared > 1) ? places[0] : undefined, places, unknown, heard, ...(choices.length > 1 ? { choices } : {}),
  };
}

/** For tests/search/score.mjs: whether the page shows an answer, and the subjects of the results in order. */
export function probe(question: string) {
  const found = discover(question);
  return { sure: found.sure, subjects: Array.from(new Set(found.places.map((p) => p.subject))), text: found.answer?.answer ?? found.explained?.text, asks: Boolean(found.choices), offers: Boolean(found.maybe) };
}
/** For tests/search/methods.mjs: every text that a page or an answer shows, with its subject, so that other methods search the same content. */
export const textsFor = () => [
  ...INVESTIGATIONS.map((i) => ({ subject: i.id, text: `${i.question} ${i.answer}` })),
  ...PLACES.map(({ subject, title, what }) => ({ subject, text: `${title}. ${what}` })),
  ...Object.keys(ANSWERS).flatMap((id) => { const at = FRAMES.find((frame) => frame.text === id); return at ? [{ subject: at.subject, text: `${ANSWERS[id as WrittenId].title}. ${ANSWERS[id as WrittenId].text}` }] : []; }),
  ...FRAMES.filter((frame) => !frame.text).flatMap((frame) => { const e = frame.everyday && everyday(frame.everyday); const x = explanationOf(frame); return x ? [{ subject: frame.subject, text: `${e ? e.ask : x.title}. ${x.text}` }] : []; }),
];
