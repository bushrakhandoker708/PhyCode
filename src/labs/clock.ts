export interface Short {
  from: number;
  rate: number;
  /** Shown once at its true speed first, and this many seconds later again slowly, as in crash-test films. */
  again?: number;
  /** The slow part ends here, and the rest runs at its true speed. */
  to?: number;
  /** Shown at its true speed only. The slow showing comes when somebody asks for it, with closer(). */
  ask?: boolean;
}

/** The time of a run. One clock drives the 3D world, the 2D drawing and the numbers, so switching the view never loses the moment. */
export class Clock {
  time = 0;
  length = 0;
  playing = false;
  /** Simulated seconds for one real second. */
  pace = 1;
  slow = false;
  /** The part from `from` on is shown at `rate`, for things that are too quick to see. */
  short: Short | null = null;
  /** The quick part was shown at its true speed, and now comes again slowly. */
  replay = false;
  private hold = 0;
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
  set(length: number, short: Short | null = null) {
    this.stop();
    this.short = short;
    this.length = length;
    this.time = 0;
    this.replay = false;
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
    this.replay = this.replay && Boolean(this.short) && from > this.short!.from;
    this.hold = 0;
    const again = this.short?.again && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? this.short.again : 0;
    this.last = performance.now();
    /** How long the picture before took. */
    let before = 0;
    const step = (now: number) => {
      // A tab that slept must not jump to the end.
      // The first picture can carry a time from before the press.
      const real = Math.max(0, (now - this.last) / 1000);
      // But a computer that needs long for every picture keeps to real time, so that nobody waits there for the end of a run.
      const dt = Math.min(real, Math.max(0.1, Math.min(1, before)));
      before = real;
      this.last = now;
      const { short } = this;
      if (this.hold > 0) {
        this.hold -= dt;
        if (this.hold <= 0) {
          this.time = short!.from;
          this.replay = true;
        }
        this.frame = requestAnimationFrame(step);
        return this.tell();
      }
      const quick = !short || this.time < short.from || ((again > 0 || short.ask) && !this.replay) || (short.to !== undefined && this.time >= short.to);
      const next = this.time + dt * this.pace * (this.slow ? 0.2 : 1) * (quick ? 1 : short!.rate);
      // One step never jumps over the start of the quick part.
      this.time = Math.min(this.length, quick && short && !again && !short.ask ? Math.min(short.from, next) : next);
      if (this.time >= this.length && again && !this.replay) {
        this.hold = again;
        this.frame = requestAnimationFrame(step);
        return this.tell();
      }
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
  /** The quick part once more, slowly, with a moment of true speed before it. */
  closer() {
    if (!this.short) return;
    this.play(Math.max(0, this.short.from - 0.25));
    this.replay = true;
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
