/** The time of a run. One clock drives the 3D world, the 2D drawing and the numbers, so switching the view never loses the moment. */
export class Clock {
  time = 0;
  length = 0;
  playing = false;
  /** Simulated seconds for one real second. */
  pace = 1;
  slow = false;
  /** The part from `from` on is shown at `rate`, for things that are too quick to see. */
  short: { from: number; rate: number } | null = null;
  private frame = 0;
  private last = 0;
  private listeners = new Set<(clock: Clock) => void>();
  private ended = new Set<() => void>();

  listen(tell: (clock: Clock) => void) {
    this.listeners.add(tell);
    return () => void this.listeners.delete(tell);
  }
  onEnd(tell: () => void) {
    this.ended.add(tell);
    return () => void this.ended.delete(tell);
  }
  private tell() {
    this.listeners.forEach((f) => f(this));
  }
  /** A new run. Very long ones are played faster so that nobody waits; the page says so. */
  set(length: number, short: { from: number; rate: number } | null = null) {
    this.stop();
    this.short = short;
    this.length = length;
    this.time = 0;
    this.pace = length > 9 ? length / 9 : 1;
    this.tell();
  }
  play(from = this.time >= this.length ? 0 : this.time) {
    this.stop();
    this.time = from;
    if (this.length <= 0) {
      this.tell();
      this.ended.forEach((f) => f());
      return;
    }
    this.playing = true;
    this.last = performance.now();
    const step = (now: number) => {
      // A tab that slept must not jump to the end.
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      const { short } = this;
      const quick = !short || this.time < short.from;
      const next = this.time + dt * this.pace * (this.slow ? 0.2 : 1) * (quick ? 1 : short!.rate);
      // One step never jumps over the start of the quick part.
      this.time = Math.min(this.length, quick && short ? Math.min(short.from, next) : next);
      if (this.time >= this.length) this.playing = false;
      else this.frame = requestAnimationFrame(step);
      this.tell();
      if (!this.playing) this.ended.forEach((f) => f());
    };
    this.frame = requestAnimationFrame(step);
    this.tell();
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.playing = false;
  }
  pause() {
    this.stop();
    this.tell();
  }
  seek(time: number) {
    this.stop();
    this.time = Math.min(this.length, Math.max(0, time));
    this.tell();
  }
  setSlow(on: boolean) {
    this.slow = on;
    this.tell();
  }
  finish() {
    this.seek(this.length);
    this.ended.forEach((f) => f());
  }
  dispose() {
    this.stop();
    this.listeners.clear();
    this.ended.clear();
  }
}
