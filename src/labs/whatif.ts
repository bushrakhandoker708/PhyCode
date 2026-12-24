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
