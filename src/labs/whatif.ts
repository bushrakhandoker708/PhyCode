/**
 * Opens "What if" of the braking case at a chosen time, from anywhere on the page: askWhatIf(0.8).
 * If the case is not open yet, it takes the value when it opens. It only tries the time out and never changes the student's code.
 */
let waiting: number | null = null;
let hear: ((value: number) => void) | null = null;

export function askWhatIf(value: number) {
  if (!Number.isFinite(value)) return;
  if (hear) hear(value);
  else waiting = value;
}
/** For the player of the case. */
export function onWhatIf(tell: (value: number) => void) {
  hear = tell;
  if (waiting !== null) tell(waiting);
  waiting = null;
  return () => void (hear === tell && (hear = null));
}

/** Where the player of the braking case stands. All times are seconds of the run itself. */
export interface Moment {
  time: number;
  /** The first and the last moment that can be shown. */
  from: number;
  to: number;
  playing: boolean;
  /** Whose run is on screen: the student's own code, a time that is only tried out, or the right answer watched alone. */
  shown: "code" | "try" | "right";
}
interface Controls {
  seek: (time: number) => void;
  pause: () => void;
  play: () => void;
  step: (way: 1 | -1) => void;
}
let controls: Controls | null = null;
let moment: Moment | null = null;
const listeners = new Set<(moment: Moment | null) => void>();

/**
 * Steers the open player of the braking case from anywhere on the page. Each call says whether a player was there to hear it.
 * seek() and step() also pause.
 */
export const player = {
  seek: (time: number) => Number.isFinite(time) && controls !== null && (controls.seek(time), true),
  pause: () => controls !== null && (controls.pause(), true),
  play: () => controls !== null && (controls.play(), true),
  step: (way: 1 | -1) => controls !== null && (controls.step(way), true),
  /** Tells the moment at once and at every change, and null while no player is open. */
  subscribe(tell: (moment: Moment | null) => void) {
    listeners.add(tell);
    tell(moment);
    return () => void listeners.delete(tell);
  },
};
const say = (next: Moment | null) => {
  moment = next;
  listeners.forEach((f) => f(next));
};
/** For the player of the case. */
export function steer(own: Controls) {
  controls = own;
  return { say: (next: Moment) => controls === own && say(next), leave: () => void (controls === own && ((controls = null), say(null))) };
}
