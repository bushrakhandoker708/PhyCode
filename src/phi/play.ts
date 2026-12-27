import { t, type T } from "./words.ts";

/**
 * The playful minute with Phi: a golden spark, and the bird that follows it. Only numbers for a picture. Nothing in here reads or changes an
 * experiment, code, a mark or an attempt, and the drawn line is never called a flight path: it follows the hand, not gravity.
 */
export interface Point {
  x: number;
  y: number;
}
export interface Room {
  width: number;
  height: number;
}
/** The size of the bird's picture for a stage. */
export const birdSize = ({ width, height }: Room) => Math.round(Math.max(84, Math.min(150, width * 0.34, height * 0.5)));
/** Where the end of the golden tail and the beak are in the picture, as parts of its size. */
export const NIB = { x: 0.127, y: 0.955 };
const BEAK = { x: 0.545, y: 0.64 };

export const inside = (p: Point, { width, height }: Room, edge = 26): Point => ({ x: Math.min(width - edge, Math.max(edge, p.x)), y: Math.min(height - edge, Math.max(edge, p.y)) });
/** The middle of the bird when it waits beside the spark: to its left, or to its right where there is no room. */
export function beside(spark: Point, room: Room): Point {
  const size = birdSize(room);
  const gap = size * 0.52;
  const x = spark.x - gap >= size * 0.42 ? spark.x - gap : spark.x + gap;
  return inside({ x, y: spark.y - (BEAK.y - 0.5) * size * 0.4 }, room, size * 0.44);
}
export interface Bird extends Point {
  vx: number;
  vy: number;
}
/** One moment of the flight: it follows a little late, never leaves the stage, and never shoots past by much. */
export function follow(bird: Bird, goal: Point, dt: number, room: Room): Bird {
  let { x, y, vx, vy } = bird;
  // Small equal steps, so that a slow computer sees the same flight.
  const n = Math.max(1, Math.ceil(Math.min(0.25, dt) / 0.008));
  const h = Math.min(0.25, dt) / n;
  for (let i = 0; i < n; i++) {
    vx += ((goal.x - x) * 60 - vx * 13) * h;
    vy += ((goal.y - y) * 60 - vy * 13) * h;
    x += vx * h;
    y += vy * h;
  }
  const kept = inside({ x, y }, room, birdSize(room) * 0.4);
  return { ...kept, vx: kept.x === x ? vx : 0, vy: kept.y === y ? vy : 0 };
}
export const resting = (bird: Bird, goal: Point) => Math.hypot(bird.x - goal.x, bird.y - goal.y) < 1 && Math.hypot(bird.vx, bird.vy) < 4;
/** How far it leans into the flight, in degrees. */
export const lean = (bird: Bird) => Math.max(-16, Math.min(16, bird.vx * 0.03));
/** The end of the tail for a bird at this place. */
export function nibOf(bird: Point, room: Room, degrees = 0): Point {
  const size = birdSize(room);
  const [x, y, a] = [(NIB.x - 0.5) * size, (NIB.y - 0.5) * size, (degrees * Math.PI) / 180];
  return { x: bird.x + x * Math.cos(a) - y * Math.sin(a), y: bird.y + x * Math.sin(a) + y * Math.cos(a) };
}
/** Where the spark goes by itself after "Fly the spark": one loop, from where it is to the upper right. `k` from 0 to 1. */
export function loop(from: Point, room: Room, k: number): Point {
  const soft = k * k * (3 - 2 * k);
  const to = { x: room.width * 0.8, y: room.height * 0.3 };
  const r = Math.min(room.width, room.height) * 0.24 * Math.sin(Math.PI * k);
  return inside({ x: from.x + (to.x - from.x) * soft - r * Math.sin(2 * Math.PI * k), y: from.y + (to.y - from.y) * soft + r * (Math.cos(2 * Math.PI * k) - 1) * 0.9 }, room);
}
export const lengthOf = (path: Point[]) => path.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) : 0), 0);

/** Something to try, for somebody who does not know what to ask. Each one is a real page that works without an account. */
export const SURPRISES: { ask: T; go: T; href: string }[] = [
  { ask: t("Can a longer way save energy?", "লম্বা পথে কি শক্তি বাঁচতে পারে?"), go: t("Guide the lunar rover", "চাঁদের রোভার চালাও"), href: "/mission/last-signal" },
  { ask: t("Can a lighter car hit harder than a heavy one?", "হালকা গাড়ি কি ভারী গাড়ির চেয়ে জোরে ধাক্কা দিতে পারে?"), go: t("Let two cars push", "দুই গাড়ির তুলনা করো"), href: "/investigate/car-and-truck" },
  { ask: t("1,024 speeds, 10 launches. Can you find the slowest one that escapes?", "১,০২৪টা বেগ, ১০টা উৎক্ষেপণ। সবচেয়ে কম কোন বেগে মুক্তি মেলে, বের করতে পারবে?"), go: t("Launch a rocket", "রকেট ছাড়ো"), href: "/investigate/escape-earth" },
  { ask: t("Today’s mystery: one strange thing, one guess.", "আজকের রহস্য: একটা অদ্ভুত ঘটনা, একটা অনুমান।"), go: t("Open today’s mystery", "আজকের রহস্য খোলো"), href: "/mystery" },
];
export const THROW = "/experiment/projectile";
