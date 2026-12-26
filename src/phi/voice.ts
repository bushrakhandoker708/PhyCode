/**
 * Phi's voice. Off until the visitor turns it on, and off again when the tab is closed. It reads the words that stand on the screen, no others.
 * Two sources, nothing else: sound files made for exactly these words, or a voice that is installed on this device. A browser voice that works
 * through a server is never used, so no text leaves the device. Without either, there is no button.
 */
export type Tongue = "en" | "bn";
export interface VoiceState {
  on: boolean;
  speaking: boolean;
  /** Languages that can be heard here. */
  can: Record<Tongue, boolean>;
}
const FILES = "/phi-voice/v1/";
const KEY = "phycode-phi-sound";
export const SILENT: VoiceState = { on: false, speaking: false, can: { en: false, bn: false } };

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
let made: Promise<Record<string, string>> | null = null;
let player: HTMLAudioElement | null = null;
/** Counts what was asked for, so that an older answer can never speak after a newer one, or after Stop. */
let turn = 0;
let begun = false;

const synth = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);
const look = () => {
  const voices = synth()?.getVoices() ?? [];
  set({ can: { en: Boolean(voiceFor(voices, "en")), bn: Boolean(voiceFor(voices, "bn")) } });
};
function begin() {
  if (begun) return;
  begun = true;
  look();
  synth()?.addEventListener?.("voiceschanged", look);
  window.addEventListener("pagehide", stop);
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
const play = (file: string) =>
  new Promise<void>((done, fail) => {
    player ??= new Audio();
    player.onended = () => done();
    player.onpause = () => done();
    player.onerror = () => fail(new Error(file));
    player.src = FILES + file;
    player.play().catch(fail);
  });
const read = (line: string, tongue: Tongue) =>
  new Promise<void>((done) => {
    const own = voiceFor(synth()?.getVoices() ?? [], tongue);
    if (!own) return done();
    const words = new SpeechSynthesisUtterance(line);
    words.voice = own;
    words.lang = own.lang;
    words.onend = words.onerror = () => done();
    synth()!.speak(words);
  });
/** Reads the lines, one after the other. Whatever was being said stops first. */
export async function speak(lines: string[], tongue: Tongue) {
  stop();
  const mine = turn;
  const words = lines.map((line) => line.trim()).filter(Boolean);
  if (!state.on || !words.length) return;
  set({ speaking: true });
  try {
    made ??= fetch(`${FILES}lines.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    const files = filesFor(words, await made);
    if (turn !== mine) return;
    try {
      if (!files) throw new Error("no files");
      for (const file of files) {
        await play(file);
        if (turn !== mine) return;
      }
    } catch {
      if (turn !== mine) return;
      for (const line of words) {
        await read(line, tongue);
        if (turn !== mine) return;
      }
    }
  } finally {
    if (turn === mine) set({ speaking: false });
  }
}
