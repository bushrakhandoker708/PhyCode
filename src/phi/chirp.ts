/**
 * The small sounds of Phi that are not words. Each one is calculated here from a few lines, so there is no file and nobody else's sound in it.
 * They are heard only while Phi's voice is switched on, softly, and never over a sentence.
 */
export type Chirp = "happy" | "curious" | "gasp" | "rustle" | "land" | "hum" | "yawn" | "celebrate" | "huff" | "whee";
/** Seconds. All different, so that a recording of the page can tell them apart. */
export const LONG: Record<Chirp, number> = { happy: 0.34, curious: 0.26, gasp: 0.2, rustle: 0.42, land: 0.24, hum: 0.62, yawn: 1.1, celebrate: 0.72, huff: 0.3, whee: 0.95 };

/** One whistled note that glides from one pitch to another, with a little warble, as small birds do. */
const note = (s: number, from: number, long: number, low: number, high: number, warble = 0, loud = 1) => {
  const k = (s - from) / long;
  if (k <= 0 || k >= 1) return 0;
  const shape = Math.min(1, k * 9) * Math.pow(1 - k, 0.9);
  // The phase is the pitch added up over time.
  const u = s - from;
  const phase = 2 * Math.PI * (low * u + ((high - low) * u * u) / (2 * long)) + warble * Math.sin(2 * Math.PI * 27 * u);
  return loud * shape * (Math.sin(phase) + 0.22 * Math.sin(2 * phase) + 0.06 * Math.sin(3 * phase));
};
/** The same quiet noise every time. */
const noise = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return 2 * (x - Math.floor(x)) - 1;
};

export function samplesOf(name: Chirp, rate: number): Float32Array {
  const out = new Float32Array(Math.round(LONG[name] * rate));
  let soft = 0, softer = 0;
  for (let i = 0; i < out.length; i++) {
    const s = i / rate, k = s / LONG[name];
    let x = 0;
    if (name === "happy") x = note(s, 0, 0.13, 1500, 2150, 0.5) + note(s, 0.14, 0.18, 1900, 2500, 0.7, 0.9);
    else if (name === "curious") x = note(s, 0, 0.24, 1150, 2050, 0.25);
    else if (name === "gasp") x = note(s, 0.02, 0.15, 1700, 2700, 0, 0.7) + noise(i) * 0.12 * Math.sin(Math.PI * k);
    else if (name === "celebrate") x = note(s, 0, 0.12, 1320, 1480, 0.4) + note(s, 0.14, 0.12, 1660, 1860, 0.4) + note(s, 0.28, 0.4, 1980, 2640, 1, 0.95);
    else if (name === "whee") x = note(s, 0, 0.93, 900, 2300, 0.9, 0.8);
    else if (name === "hum") x = 0.8 * Math.sin(Math.PI * k) * Math.sin(2 * Math.PI * (420 * s + 6 * Math.sin(s * 9)) * 1);
    else if (name === "yawn") x = 0.75 * Math.pow(Math.sin(Math.PI * k), 1.4) * Math.sin(2 * Math.PI * (1050 * s - 330 * s * s));
    else {
      // Air and feathers: noise with its sharp edge taken off.
      soft += (noise(i) - soft) * (name === "land" ? 0.05 : name === "huff" ? 0.16 : 0.42);
      softer += (soft - softer) * 0.03;
      const air = soft - softer;
      if (name === "rustle") x = air * 1.1 * Math.pow(Math.max(0, Math.sin(Math.PI * k * 3.2)), 2) * (1 - k);
      else if (name === "huff") x = air * 2 * Math.min(1, k * 8) * (1 - k) * (1 - k);
      else x = (air * 2.2 + 0.9 * Math.sin(2 * Math.PI * (150 * s - 160 * s * s))) * Math.min(1, k * 40) * Math.pow(1 - k, 3);
    }
    out[i] = Math.max(-1, Math.min(1, x * 0.6));
  }
  return out;
}

let context: AudioContext | null = null;
const ready = new Map<Chirp, AudioBuffer>();
let last = { name: "" as Chirp | "", at: -9 };
/** Plays one. Call it only when the voice is on. The same sound does not come twice within a moment. */
export function playChirp(name: Chirp, volume = 0.16) {
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    if (context.currentTime - last.at < (last.name === name ? 0.9 : 0.12)) return;
    last = { name, at: context.currentTime };
    let sound = ready.get(name);
    if (!sound) {
      const samples = samplesOf(name, context.sampleRate);
      sound = context.createBuffer(1, samples.length, context.sampleRate);
      sound.getChannelData(0).set(samples);
      ready.set(name, sound);
    }
    const from = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = volume;
    from.buffer = sound;
    from.connect(gain).connect(context.destination);
    from.start();
  } catch {} // Without sound the movement says it.
}
