import list from "./videos.json" with { type: "json" };

/**
 * Chooses one video and says why. Plain rules on the topic, the learner's own mistakes, language, level and time: no AI and no ranking by popularity.
 * It never gives a moment inside a video, because nobody has checked one.
 */
export interface Video {
  id: string;
  title: string;
  channel: string;
  seconds: number;
  why: string;
  /** The transcript was read. False: only the page was checked (title, channel, length, description). */
  read: boolean;
  /** 1 start, 2 school, 3 deeper. Judged from title, channel and length. */
  level: 1 | 2 | 3;
}
export interface Topic { id: string; name: string; videos: Video[] }
export const TOPICS = list.topics as Topic[];
export const topicBy = (id: string) => TOPICS.find((topic) => topic.id === id);

/** Other names for a topic: lessons, formulas, problems, Phi's subjects and Phi Diagnose's teaching steps. */
const SAME: Record<string, string> = {
  braking: "braking-and-stopping-distance", "latest-brake": "braking-and-stopping-distance", "braking-distance": "braking-and-stopping-distance", "wet-road": "braking-and-stopping-distance", "safe-speed": "braking-and-stopping-distance",
  "sprint-energy": "kinetic-energy", energy: "kinetic-energy",
  "thousand-cars": "time-complexity", "smallest-speeds": "binary-search", "floating-fluid": "binary-search", "planet-with-air": "binary-search", "escape-from-earth": "binary-search", "binary search": "binary-search",
  gravity: "gravity-and-distance", gravitation: "gravity-and-distance", attraction: "force-between-two-masses", "escape velocity": "escape-speed", orbits: "orbital-speed",
  "second-law": "newtons-second-law", newton: "forces-and-newtons-laws", acceleration: "velocity-and-acceleration", "fall-time": "velocity-and-acceleration", momentum: "momentum-and-collisions", "billiard-line": "momentum-and-collisions",
  projectile: "projectile-motion", projectiles: "projectile-motion", "clear-the-wall": "projectile-motion", pressure: "pressure-under-water",
  "fastest-athlete": "arrays-and-sliding-window", "rainiest-week": "arrays-and-sliding-window", "detect-collision": "sorting-with-a-sweep", "satellite-rescue": "dijkstra", rover: "dijkstra", "last-signal": "a-star", "flooded-station": "bfs", "fuel-planning": "dynamic-programming",
  // Phi Diagnose, in the Escape mission.
  "step:energy": "escape-speed", "step:objective": "binary-search", "step:interval": "binary-search", "step:stopping": "binary-search", "step:cost": "time-complexity",
};

/** Phi's own keys, such as "term:binary search", mean the same as the plain name. */
export const topicFor = (at: string | undefined): Topic | undefined => {
  const id = (at ?? "").toLowerCase().replace(/^(concept|term):/, "");
  return topicBy(SAME[id] ?? id);
};

/** What has to be clear first. Only asked for when the learner's own record shows an open mistake there. */
const NEEDS: Record<string, string> = {
  "braking-and-stopping-distance": "kinetic-energy", "escape-speed": "gravity-and-distance", "energy-of-an-orbit": "orbital-speed", "orbital-speed": "gravity-and-distance", dijkstra: "bfs", "a-star": "dijkstra", "time-complexity": "binary-search",
  "momentum-and-collisions": "kinetic-energy", buoyancy: "pressure-under-water",
};
/** One short thing to do with the idea after watching. */
const DO: Record<string, { text: string; href: string }> = {
  "kinetic-energy": { text: "Double the speed and guess the new energy before you look.", href: "/experiment/kinetic-energy" },
  "braking-and-stopping-distance": { text: "Find the last safe moment to brake, and watch your own answer drive.", href: "/solve/latest-brake" },
  "binary-search": { text: "Find the slowest launch that escapes, with as few launches as you can.", href: "/mission/escape-from-earth" },
  "escape-speed": { text: "Phi says a heavier rocket needs more speed. Find the experiment that shows it is wrong.", href: "/prove-phi-wrong?claim=escape-mass" },
  "time-complexity": { text: "Race two ways of solving the same problem.", href: "/arena" },
  "gravity-and-distance": { text: "Go twice as far from the planet and guess the pull first.", href: "/experiment/gravity" },
  "force-between-two-masses": { text: "Double one mass, then the distance. Which changes the pull more?", href: "/experiment/attraction" },
  "orbital-speed": { text: "Raise the orbit and guess whether the satellite gets faster.", href: "/experiment/orbital-speed" },
  velocity: { text: "Set an acceleration and guess the speed after five seconds.", href: "/experiment/velocity" },
  "velocity-and-acceleration": { text: "Set an acceleration and guess the speed after five seconds.", href: "/experiment/velocity" },
  displacement: { text: "Double the time and guess how the distance changes.", href: "/experiment/displacement" },
  "newtons-second-law": { text: "Double the mass and guess what happens to the acceleration.", href: "/experiment/second-law" },
  "forces-and-newtons-laws": { text: "Double the mass and guess what happens to the acceleration.", href: "/experiment/second-law" },
  "momentum-and-collisions": { text: "Change the mass, then the speed. Does momentum treat them the same?", href: "/experiment/momentum" },
  "energy-and-momentum": { text: "Double the speed: which one doubles, and which one becomes four times as big?", href: "/experiment/kinetic-energy" },
  "projectile-motion": { text: "Guess the angle that throws farthest, then test it.", href: "/experiment/projectile" },
  "pressure-under-water": { text: "Dive twice as deep and guess the pressure.", href: "/experiment/pressure" },
  buoyancy: { text: "Guess whether it floats before you let go.", href: "/experiment/buoyancy" },
  "arrays-and-sliding-window": { text: "Find the fastest stretch without adding everything up again.", href: "/solve/fastest-athlete" },
  "sorting-with-a-sweep": { text: "Sort first, then find the collision in one pass.", href: "/solve/detect-collision" },
  bfs: { text: "Follow the water through the flooded station, one room a minute.", href: "/solve/flooded-station" },
  dfs: { text: "Watch depth-first search explore the rover's terrain, and compare it with the others.", href: "/mission/last-signal" },
  dijkstra: { text: "Find the fastest way for a radio signal to reach the lost probe.", href: "/solve/satellite-rescue" },
  "greedy-search": { text: "Watch greedy search on the rover's terrain. Does it find the cheapest route?", href: "/mission/last-signal" },
  "a-star": { text: "Guide the rover home on the least battery.", href: "/mission/last-signal" },
  "dynamic-programming": { text: "Reach the target with as few fuel stops as you can.", href: "/solve/fuel-planning" },
  "event-simulation": { text: "Jump from collision to collision on the billiard line.", href: "/solve/billiard-line" },
};

/** For a learner who is already on the page of the first task. */
const THEN: Record<string, { text: string; href: string }> = {
  "binary-search": { text: "Use the same halving somewhere else: find the lightest fluid that still floats a body.", href: "/solve/floating-fluid" },
  "braking-and-stopping-distance": { text: "Turn the question round: what is the fastest speed that still stops in time?", href: "/solve/safe-speed" },
};

export interface Wish {
  /** The page the learner is on, so that a task never leads back to it. */
  here?: string;
  /** Minutes the learner has. */
  minutes?: number;
  level?: 1 | 2 | 3;
  bengali?: boolean;
  /** Videos the learner passed over just now. When all are passed over, the first one comes round again. */
  skip?: string[];
  /** Videos already opened here. */
  seen?: string[];
  /** A fact that Phi has just confirmed with the learner, in a whole sentence. It becomes the first reason. */
  because?: string;
  /** Problems the learner got wrong and has not repaired, with their titles. */
  mistakes?: { id: string; title: string }[];
}
export interface Pick {
  topic: Topic;
  video: Video;
  /** Each reason is a fact about the learner or the video. */
  reasons: string[];
  other: Video | null;
  then: { text: string; href: string } | null;
}
export const lengthOf = ({ seconds }: Video) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** One video for this topic, and why. Null when the list has none. */
export function recommend(at: string | undefined, wish: Wish = {}): Pick | null {
  const asked = topicFor(at);
  if (!asked) return null;
  const wrongOn = (id: string) => wish.mistakes?.find((m) => topicFor(m.id)?.id === id);
  const first = topicBy(NEEDS[asked.id] ?? "");
  const gap = first && !wrongOn(asked.id) ? wrongOn(first.id) : undefined;
  const topic = gap ? first! : asked;
  const mine = wrongOn(topic.id);
  const limit = (wish.minutes ?? Infinity) * 60;
  const level = wish.level ?? (mine ? 1 : 2);
  // Fits the time, not seen yet, near the level, transcript read; then the order of the list, which is best first.
  const cost = (v: Video, i: number) => (v.seconds > limit ? 1000 + v.seconds : 0) + (wish.seen?.includes(v.id) ? 100 : 0) + Math.abs(v.level - level) * 10 + (v.read ? 0 : 5) + i;
  const left = topic.videos.filter((v) => !wish.skip?.includes(v.id));
  const turn = left.length ? left : topic.videos;
  const [video] = turn.map((v, i) => ({ v, c: cost(v, i) })).sort((a, b) => a.c - b.c).map(({ v }) => v);
  const reasons = [
    wish.because && !gap ? wish.because : gap ? `${asked.name} builds on ${topic.name.toLowerCase()}, and “${gap.title}” is still open.` : mine ? `You got “${mine.title}” wrong and have not repaired it yet.` : `It is about ${topic.name.toLowerCase()}, what you are working on.`,
    video.why,
  ];
  if (wish.minutes) reasons.push(video.seconds <= limit ? `It fits into ${wish.minutes} minutes.` : `It is longer than ${wish.minutes} minutes.${topic.videos.some((v) => v.seconds <= limit) ? "" : " The list has no shorter one on this."}`);
  if (wish.level && video.level === wish.level) reasons.push("It fits the depth you chose in Phi's settings.");
  if (wish.seen?.includes(video.id)) reasons.push("You have opened it before.");
  if (wish.bengali) reasons.push("It is in English. No Bengali video has been reviewed yet, but Phi can explain the idea in Bengali.");
  return { topic, video, reasons, other: topic.videos.find((v) => v.id !== video.id) ?? null, then: [DO[topic.id], THEN[topic.id]].find((task) => task && task.href.split("?")[0] !== wish.here) ?? null };
}
export const TASKS = [...Object.entries(DO), ...Object.entries(THEN)];
