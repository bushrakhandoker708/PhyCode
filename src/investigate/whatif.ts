import { brakeRun, REACTION, type BrakeRun } from "../labs/brake.ts";
import { PLANETS } from "../mission/escape.ts";
import { climbOf, TILT, type Climb } from "../mission/hunt.ts";
import type { Road } from "./stop.ts";

/** "What if?": the learner's own run again with exactly one thing changed, so that both can be watched at the same time. */
const n = (x: number) => String(Number(x.toFixed(1)));
const kmh = (v: number) => n(v * 3.6);

/* The road */
export interface Drive {
  road: Road;
  wait: number;
  reaction: number;
}
const need = (r: Road) => (r.v * r.v) / (2 * r.a);
export const ROAD_CHANGES = [
  { id: "sooner", ask: "the driver reacts 0.2 s sooner", name: "Reacts sooner", change: (d: Drive): Drive => ({ ...d, reaction: d.reaction - 0.2 }), why: (d: Drive) => `${n(d.road.v)} m/s · 0.2 s: the brakes begin ${n(d.road.v * 0.2)} m earlier.` },
  { id: "slower", ask: "the car is 10 km/h slower", name: "10 km/h slower", change: (d: Drive): Drive => ({ ...d, road: { ...d.road, v: d.road.v - 10 / 3.6 } }), why: (d: Drive, e: Drive) => `The car comes less far before the brakes work, and they need ${n(need(e.road))} m in place of ${n(need(d.road))}.` },
  { id: "rain", ask: "the brakes hold half as well, as in the rain", name: "Half the brakes", change: (d: Drive): Drive => ({ ...d, road: { ...d.road, a: d.road.a / 2 } }), why: (d: Drive, e: Drive) => `Half of the braking needs twice the road: ${n(need(e.road))} m in place of ${n(need(d.road))}.` },
  { id: "double", ask: "the car is twice as fast", name: "Twice as fast", change: (d: Drive): Drive => ({ ...d, road: { ...d.road, v: d.road.v * 2 } }), why: (d: Drive, e: Drive) => `Twice the speed needs four times the road to brake: ${n(need(e.road))} m in place of ${n(need(d.road))}.` },
];
export const outcome = (run: BrakeRun) => (run.touch ? `hits the wall at ${kmh(run.touch.v)} km/h` : run.over > -0.05 ? "stops right at the wall" : `stops ${n(-run.over)} m before the wall`);
export function roadTwin(road: Road, wait: number, id: string) {
  const c = ROAD_CHANGES.find((x) => x.id === id)!;
  const mine: Drive = { road, wait, reaction: REACTION };
  const theirs = c.change(mine);
  const [a, b] = [mine, theirs].map((d) => brakeRun({ ...d.road, wait: d.wait, reaction: d.reaction }));
  return { change: c, theirs, mine: a, other: b, says: [outcome(a), outcome(b)], why: c.why(mine, theirs) };
}

/* The sky */
export interface World {
  name: string;
  mu: number;
  radius: number;
  picture: string;
}
type Planet = (typeof PLANETS)["earth"];
export interface Start {
  v: number;
  lean: number;
  planet: Planet;
  picture: string;
}
const EARTH: Start = { v: 0, lean: TILT, planet: PLANETS.earth, picture: "/labs/earth.webp" };
export const SKY_CHANGES = [
  { id: "half", ask: "the Earth pulled half as strongly", name: "Half the gravity", change: (s: Start): Start => ({ ...s, planet: { ...s.planet, mu: s.planet.mu / 2 } }), why: "The same speed carries it higher, because less pull takes that speed away." },
  { id: "mars", ask: "you launched from Mars", name: "From Mars", change: (s: Start): Start => ({ ...s, planet: PLANETS.mars, picture: "/labs/mars.webp" }), why: "Mars has about a tenth of the mass of the Earth, so it pulls less." },
  { id: "steep", ask: "you launched almost straight up", name: "Almost straight up", change: (s: Start): Start => ({ ...s, lean: 85 }), why: "It climbs higher, because less of the speed goes sideways. But the energy is the same, so the angle does not decide whether it escapes." },
  { id: "double", ask: "you launched twice as fast", name: "Twice as fast", change: (s: Start): Start => ({ ...s, v: s.v * 2 }), why: "Twice the speed is four times the energy for the climb." },
];
/** During the hunt nobody gets a launch for free, so the speed itself cannot be changed. */
export const skyChanges = (over: boolean) => SKY_CHANGES.filter((c) => over || c.id !== "double");
export function skyTwin(v: number, id: string) {
  const c = SKY_CHANGES.find((x) => x.id === id)!;
  const mine: Start = { ...EARTH, v };
  const theirs = c.change(mine);
  const of = (s: Start): Climb => climbOf(s.v, s.lean, s.planet);
  return { change: c, mine: { ...mine, climb: of(mine) }, other: { ...theirs, climb: of(theirs) } };
}
