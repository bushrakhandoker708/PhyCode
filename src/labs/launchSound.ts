/**
 * The sound of the launch on the home page, made here from noise, so there is no recording to license. It is silent until
 * somebody asks for it. The push is heard at the ground and fades with the air: about 12 km up there is little left to carry
 * it, and in space there is nothing. The quiet note at the end belongs to the page, not to the flight.
 */
export class LaunchSound {
  private context: AudioContext | null = null;
  private level: GainNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  on = false;
  /** Only from a press: a browser allows no sound before that. */
  turn(on: boolean) {
    this.on = on;
    if (on && !this.context) this.context = new AudioContext();
    if (on) void this.context?.resume();
    else this.stop();
  }
  launch(v: number) {
    const c = this.context;
    if (!this.on || !c) return;
    this.stop();
    const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const data = noise.getChannelData(0);
    let low = 0;
    for (let i = 0; i < data.length; i++) data[i] = (low += (Math.random() * 2 - 1 - low) * 0.06) * 5;
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(900, c.currentTime);
    filter.frequency.exponentialRampToValueAtTime(140, c.currentTime + 1.6);
    const level = c.createGain();
    level.gain.setValueAtTime(0, c.currentTime);
    level.gain.linearRampToValueAtTime(0.35 + 0.02 * v, c.currentTime + 0.03);
    source.connect(filter).connect(level).connect(c.destination);
    source.start();
    [this.source, this.level] = [source, level];
  }
  /** Called with the height during the flight, in km. */
  height(km: number, v: number) {
    if (this.level && this.context) this.level.gain.setTargetAtTime((0.35 + 0.02 * v) * Math.exp(-km / 12), this.context.currentTime, 0.12);
  }
  /** Rising for an escape, falling for a return. */
  end(escaped: boolean) {
    this.stop();
    const c = this.context;
    if (!this.on || !c) return;
    (escaped ? [392, 587] : [392, 294]).forEach((pitch, i) => {
      const [tone, level, at] = [c.createOscillator(), c.createGain(), c.currentTime + i * 0.16];
      tone.type = "sine";
      tone.frequency.value = pitch;
      level.gain.setValueAtTime(0, at);
      level.gain.linearRampToValueAtTime(0.07, at + 0.02);
      level.gain.exponentialRampToValueAtTime(0.0005, at + 0.7);
      tone.connect(level).connect(c.destination);
      tone.start(at);
      tone.stop(at + 0.75);
    });
  }
  stop() {
    const c = this.context;
    if (c && this.level) this.level.gain.setTargetAtTime(0, c.currentTime, 0.05);
    this.source?.stop((c?.currentTime ?? 0) + 0.3);
    [this.source, this.level] = [null, null];
  }
  dispose() {
    this.stop();
    void this.context?.close().catch(() => {});
    this.context = null;
  }
}
