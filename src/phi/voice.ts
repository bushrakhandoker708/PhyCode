/**
 * Phi's voice. Off until the visitor turns it on, and off again when the tab is closed. It says the words that stand on the screen, no others.
 * By itself it only plays sound files made for exactly these words, all with one voice. A voice of the device sounds different, so it reads only
 * after a press on a button that says so. A browser voice that works through a server is never used, so no text leaves the device.
 *
 * Which files: public/phi-voice/profile.json names the folder and says how its files were made. A new voice is a new folder and one changed
 * line there, and the old folder is the way back. No code changes for that.
 */
export type Tongue = "en" | "bn";
export interface VoiceState {
  on: boolean;
  speaking: boolean;
  /** The languages that an installed voice of this device can read. */
  can: Record<Tongue, boolean>;
  /** The exact words that have a sound file, with its address. Null until the list is here. */
  made: Record<string, string> | null;
}
export interface Profile {
  /** The folder in public/phi-voice. */
  folder: string;
  /** A very short sound before a discovery, as an address in public/phi-voice. */
  chime?: string;
}
const HOME = "/phi-voice/";
const KEY = "phycode-phi-sound";
/** After this long a sound is too late: the visitor has read the words already. */
const LATE = 4000;
export const SILENT: VoiceState = { on: false, speaking: false, can: { en: false, bn: false }, made: null };

/** The installed voice for a language. */
export function voiceFor<V extends { lang: string; localService: boolean; default: boolean; name: string }>(voices: V[], tongue: Tongue): V | null {
  const own = voices.filter((v) => v.localService && v.lang.toLowerCase().startsWith(tongue));
  const best = (v: V) => (/natural|enhanced|premium/i.test(v.name) ? 2 : 0) + (/en[-_](us|gb)/i.test(v.lang) ? 1 : 0) + (v.default ? 0.5 : 0);
  return own.sort((a, b) => best(b) - best(a))[0] ?? null;
}
/** The files for an answer, only when every line has one: a change of voice in the middle would sound wrong. */
export const filesFor = (lines: string[], made: Record<string, string>): string[] | null => (lines.length && lines.every((line) => Object.prototype.hasOwnProperty.call(made, line)) ? lines.map((line) => made[line]) : null);

let state: VoiceState = SILENT;
const ears = new Set<() => void>();
const set = (part: Partial<VoiceState>) => {
  state = { ...state, ...part };
  ears.forEach((tell) => tell());
};
let list: Promise<void> | null = null;
let chime: string | null = null;
let player: HTMLAudioElement | null = null;
/** Counts what was asked for, so that an older answer can never speak after a newer one, or after Stop. */
let turn = 0;
let begun = false;

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
const look = () => {
  const voices = synth()?.getVoices() ?? [];
  set({ can: { en: Boolean(voiceFor(voices, "en")), bn: Boolean(voiceFor(voices, "bn")) } });
};
/** The list of what was recorded. Nothing on the page waits for it, and without it Phi is simply silent. */
const prepare = () =>
  (list ??= (async () => {
    const get = async (path: string) => {
      const answer = await fetch(HOME + path, { cache: "no-cache", signal: AbortSignal.timeout(2 * LATE) });
      if (!answer.ok) throw new Error(path);
      return answer.json();
    };
    try {
      const profile: Profile = await get("profile.json");
      const lines: Record<string, string> = await get(`${profile.folder}/lines.json`);
      chime = profile.chime ? HOME + profile.chime : null;
      set({ made: Object.fromEntries(Object.entries(lines).map(([line, file]) => [line, `${HOME}${profile.folder}/${file}`])) });
    } catch {
      set({ made: {} });
    }
  })());
function begin() {
  if (begun) return;
  begun = true;
  look();
  synth()?.addEventListener?.("voiceschanged", look);
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => document.hidden && stop());
  void prepare();
  try {
    if (sessionStorage.getItem(KEY) === "1") set({ on: true });
  } catch {}
}
export const voice = {
  subscribe(tell: () => void) {
    begin();
    ears.add(tell);
    return () => void ears.delete(tell);
  },
  now: () => state,
};
export function stop() {
  turn++;
  player?.pause();
  synth()?.cancel();
  if (state.speaking) set({ speaking: false });
}
export function turnSound(on: boolean) {
  if (!on) stop();
  try {
    sessionStorage.setItem(KEY, on ? "1" : "0");
  } catch {}
  set({ on });
}
/** How loud each thirtieth of a second of a file is, from 0 to 1. Only for the beak: the sound itself never waits for it. */
const STEP = 1 / 30;
const heights = new Map<string, number[]>();
let loud: { file: string } | null = null;
let word = 0;
async function measure(file: string) {
  if (heights.has(file)) return;
  heights.set(file, []);
  try {
    const sound = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await (await fetch(file)).arrayBuffer());
    heights.set(file, loudness(sound.getChannelData(0), sound.sampleRate));
  } catch {} // The beak stays closed. The words are still heard.
}
export function loudness(samples: Float32Array, rate: number): number[] {
  const size = Math.max(1, Math.round(rate * STEP));
  const out: number[] = [];
  for (let at = 0; at < samples.length; at += size) {
    let sum = 0;
    const end = Math.min(samples.length, at + size);
    for (let i = at; i < end; i++) sum += samples[i] * samples[i];
    out.push(Math.sqrt(sum / (end - at)));
  }
  const top = out.reduce((a, b) => Math.max(a, b), 0);
  // What is nearly silent is a pause between words, so the beak closes there.
  return top < 1e-4 ? out.map(() => 0) : out.map((x) => (x / top < 0.06 ? 0 : Math.pow(x / top, 0.65)));
}
/** How loud Phi is right now, from 0 to 1. */
export function level(): number {
  if (!state.speaking) return 0;
  if (loud && player && !player.paused) return heights.get(loud.file)?.[Math.floor(player.currentTime / STEP)] ?? 0;
  // A voice of the device tells no loudness, only where a word begins.
  return word ? Math.max(0, 0.8 - (performance.now() - word) / 260) : 0;
}
const play = (file: string, beak = true) =>
  new Promise<void>((done, fail) => {
    player ??= new Audio();
    const own = player;
    const late = setTimeout(() => (fail(new Error(file)), own.pause()), LATE);
    const end = (then: () => void) => () => (clearTimeout(late), then());
    own.onplaying = () => clearTimeout(late);
    own.onended = own.onpause = end(done);
    own.onerror = end(() => fail(new Error(file)));
    own.src = file;
    loud = beak ? { file } : null;
    if (beak) void measure(file);
    own.play().catch((error) => end(() => fail(error))());
  });
const read = (line: string, own: SpeechSynthesisVoice) =>
  new Promise<void>((done) => {
    const words = new SpeechSynthesisUtterance(line);
    words.voice = own;
    words.lang = own.lang;
    words.onboundary = () => void (word = performance.now());
    words.onend = words.onerror = () => done();
    synth()!.speak(words);
  });
const clean = (lines: string[]) => lines.map((line) => line.trim()).filter(Boolean);
/** Whatever is being said stops, then this begins. */
async function begins(work: (mine: () => boolean) => Promise<void>) {
  stop();
  const mine = turn;
  word = 0;
  loud = null;
  try {
    await work(() => turn === mine);
  } finally {
    if (turn === mine && state.speaking) set({ speaking: false });
  }
}
/** True when Phi has its own voice for all of these words. Null: not known yet. */
export const recorded = (lines: string[], { made } = state) => (made ? Boolean(filesFor(clean(lines), made)) : null);

/** Says the lines with Phi's own voice, one after the other. Words without a sound file stay on the screen and are not said. */
export function speak(lines: string[], { first = false } = {}) {
  const words = clean(lines);
  return begins(async (mine) => {
    if (!state.on || !words.length) return;
    const asked = Date.now();
    await prepare();
    const files = filesFor(words, state.made ?? {});
    if (!mine() || !files || Date.now() - asked > LATE) return;
    set({ speaking: true });
    if (first && chime) await play(chime, false).catch(() => {});
    for (let i = 0; i < files.length; i++) {
      if (!mine()) return;
      try {
        await play(files[i]);
      } catch (error) {
        // This file cannot be heard here, so the page offers the voice of the device. Not so when the browser only waits for a first press.
        if (mine() && (error as Error).name !== "NotAllowedError") set({ made: Object.fromEntries(Object.entries(state.made ?? {}).filter(([line]) => line !== words[i])) });
        return;
      }
    }
  });
}
/** A short line of Phi beside an experiment. It never talks over an answer. */
export function remark(line: string, first = false) {
  if (!state.on || state.speaking) return;
  void speak([line], { first });
  small = { line, turn };
}
let small: { line: string; turn: number } | null = null;
let asked = 0;
/** A question was asked just now. Its answer may arrive before the panel that shows it is open, and is still a new one. */
export const expect = () => void (asked = Date.now());
let said = { id: 0, at: 0 };
/** True once for each answer. (React's strict mode opens a panel twice at the same moment.) */
export function expected(id: number) {
  const now = Date.now();
  if (now - asked > 5000 || (said.id === id && now - said.at > 300)) return false;
  said = { id, at: now };
  return true;
}
/** Stops a short line when it leaves the screen, and nothing else. */
export const hush = (line: string) => void (small?.line === line && small.turn === turn && stop());
/** The voice of the device, only after a press on the button that names it. */
export function readByDevice(lines: string[], tongue: Tongue) {
  return begins(async (mine) => {
    const own = voiceFor(synth()?.getVoices() ?? [], tongue);
    if (!own) return;
    set({ speaking: true });
    for (const line of clean(lines)) {
      if (!mine()) return;
      await read(line, own);
    }
  });
}
