import { RUN_UP, type Run } from "./physics.ts";
import type { Clock } from "./clock.ts";

/**
 * The sound of the crash lab. Recordings of metal are layered by the run: mass sets the pitch, energy sets the loudness,
 * and speed sets the rolling. Nothing is loaded or heard before the student starts a run.
 */
const NAMES = ["slam", "thud", "sheet1", "sheet2", "sheet3", "sheet4", "ring", "bits", "joint"] as const;
type Name = (typeof NAMES)[number];
/** Rails are two metres long, and the axles of the cart are this far apart. */
const RAIL = 2;
const AXLES = 0.4;
export const hasSound = (id: string) => id === "kinetic-energy";

export class CrashSound {
  private context: AudioContext | null = null;
  private out!: GainNode;
  private dry!: AudioNode;
  private roll!: { level: GainNode; low: BiquadFilterNode; grit: GainNode };
  private sounds: Partial<Record<Name, AudioBuffer>> = {};
  private playing = new Set<AudioBufferSourceNode>();
  private last = 0;
  private struck = false;
  private stopListening: () => void;
  on = true;
  run: Run | null = null;

  constructor(private clock: Clock) {
    this.stopListening = clock.listen(() => this.follow());
  }
  /** Called from a press of the student, because browsers allow sound only then. */
  wake() {
    if (this.context) return void this.context.resume().catch(() => {});
    if (typeof AudioContext === "undefined") return;
    const c = (this.context = new AudioContext());
    this.out = c.createGain();
    this.out.gain.value = this.on ? 0.9 : 0;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -10;
    limit.ratio.value = 6;
    limit.attack.value = 0.002;
    this.out.connect(limit).connect(c.destination);
    // The echo of a large hall with hard walls.
    const hall = c.createConvolver();
    const echo = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate);
    for (let side = 0; side < 2; side++) {
      const x = echo.getChannelData(side);
      let soft = 0;
      for (let i = 0; i < x.length; i++) {
        const t = i / c.sampleRate;
        // High tones die first.
        soft += (Math.random() * 2 - 1 - soft) * Math.max(0.06, 0.55 * Math.exp(-t * 2.4));
        x[i] = t < 0.012 ? 0 : soft * Math.exp(-t * 3.6);
      }
    }
    hall.buffer = echo;
    const wet = c.createGain();
    wet.gain.value = 0.34;
    const dry = c.createGain();
    dry.connect(this.out);
    dry.connect(hall).connect(wet).connect(this.out);
    this.dry = dry;
    // Steel wheels on steel: a low rumble and a little grit.
    const noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const n = noise.getChannelData(0);
    for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    const source = c.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const low = c.createBiquadFilter();
    low.type = "lowpass";
    low.Q.value = 1.4;
    const body = c.createGain();
    body.gain.value = 1.5;
    const high = c.createBiquadFilter();
    high.type = "bandpass";
    high.frequency.value = 2300;
    high.Q.value = 0.9;
    const grit = c.createGain();
    grit.gain.value = 0;
    const level = c.createGain();
    level.gain.value = 0;
    source.connect(low).connect(body).connect(level);
    source.connect(high).connect(grit).connect(level);
    level.connect(dry);
    source.start();
    this.roll = { level, low, grit };
    for (const name of NAMES)
      fetch(`/labs/sound/${name}.wav`)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
        .then((data) => c.decodeAudioData(data))
        .then((buffer) => void (this.sounds[name] = buffer))
        .catch(() => {});
  }
  set(on: boolean) {
    this.on = on;
    if (this.context) this.out.gain.setTargetAtTime(on ? 0.9 : 0, this.context.currentTime, 0.02);
  }
  private hit(name: Name, volume: number, rate = 1, after = 0) {
    const [c, buffer] = [this.context, this.sounds[name]];
    if (!c || !buffer || volume < 0.004) return;
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const gain = c.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(this.dry);
    source.onended = () => this.playing.delete(source);
    this.playing.add(source);
    source.start(c.currentTime + after);
  }
  private follow() {
    const { context: c, run, clock } = this;
    if (!c || !run) return;
    const t = clock.time;
    const before = this.last;
    this.last = t;
    if (t < before - 1e-6 || t < RUN_UP) this.struck = false;
    const { m, v } = run.values;
    const now = c.currentTime;
    const slowly = clock.slow || clock.replay || (run.short !== undefined && t > run.short.from && clock.length > 0 && !run.short.again);
    const rolling = clock.playing && t < RUN_UP && v > 0;
    const pace = slowly ? 0.18 : 1;
    this.roll.level.gain.setTargetAtTime(rolling ? Math.min(0.3, 0.03 + v * 0.0125) * (0.7 + Math.min(0.5, m / 60)) * pace : 0, now, rolling ? 0.05 : 0.015);
    this.roll.low.frequency.setTargetAtTime((90 + v * 24) * Math.pow(12 / m, 0.15) * (slowly ? 0.5 : 1), now, 0.05);
    this.roll.grit.gain.setTargetAtTime(Math.min(0.12, v * 0.007), now, 0.05);
    if (!clock.playing) {
      // A pause or a jump in time leaves no sound hanging. The end of a run rings out.
      if (t < run.length) this.quiet();
      return;
    }
    const heavy = Math.min(1.35, Math.max(0.72, Math.pow(12 / m, 0.16)));
    if (rolling && t > before && !slowly) {
      const [a, b] = [run.at(before).x, run.at(t).x];
      for (const back of [0.06, 0.06 + AXLES]) if (Math.floor((a - back) / RAIL) !== Math.floor((b - back) / RAIL)) this.hit("joint", Math.min(0.3, 0.05 + v * 0.014), heavy * (0.94 + Math.random() * 0.12));
    }
    if (t >= RUN_UP && !this.struck) {
      this.struck = true;
      this.crash(Math.min(1, Math.max(0.12, Math.sqrt(run.result / 2500))), heavy, slowly);
    }
  }
  private crash(power: number, heavy: number, slowly: boolean) {
    // The replay sounds as slowed film does: deeper, longer and further away.
    const rate = heavy * (slowly ? 0.42 : 1);
    const loud = slowly ? 0.42 : 1;
    const wide = slowly ? 7 : 1;
    this.hit("slam", 1.1 * power * loud, rate * 0.8);
    this.hit("thud", 0.9 * power * loud, rate * 0.62);
    this.hit("ring", 0.35 * power * loud, rate * 0.9, 0.004 * wide);
    // The absorber folds in stages, one sheet after the other.
    const folds = 2 + Math.round(power * 5);
    for (let i = 0; i < folds; i++) this.hit((["sheet1", "sheet2", "sheet3", "sheet4"] as const)[i % 4], (0.75 - i * 0.07) * power * loud, rate * (1.06 - i * 0.05), (0.006 + i * 0.024) * wide);
    // Loose weights land again, then the torn pieces.
    this.hit("ring", 0.3 * power * loud, rate * 1.25, 0.16 * (slowly ? 3 : 1));
    this.hit("bits", 0.34 * power * loud, slowly ? 0.6 : 1.1, 0.22 * (slowly ? 3 : 1));
  }
  private quiet() {
    this.playing.forEach((s) => s.stop());
    this.playing.clear();
  }
  dispose() {
    this.stopListening();
    this.context?.close().catch(() => {});
    this.context = null;
  }
}
