/** Small helpers for every film player: where to start again, which file to load, and the transcript. No React here, so tests can run them. */

/** One paragraph of a transcript: what is said at a time, or what is seen. */
export type TranscriptPart = { kind: "said"; at: number; text: string } | { kind: "seen"; text: string };

const KEY = "phycode-film-at-v1:";
/** Closer to the start or the end than this, a film starts from the beginning next time. */
const EDGE = 5;

/** mm:ss or hh:mm:ss to seconds. */
export function seconds(stamp: string): number | null {
  const parts = stamp.split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((p) => !Number.isFinite(p) || p < 0)) return null;
  return parts.reduce((s, p) => s * 60 + p, 0);
}
export const clock = (t: number) => {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Reads the film tools' transcript.md: "**00:08** what is said" and "*what is seen*". Anything else is left out. */
export function parseTranscript(md: string): TranscriptPart[] {
  const out: TranscriptPart[] = [];
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    const said = line.match(/^\*\*(\d{1,2}:\d{2}(?::\d{2})?)\*\*\s+(.+)$/);
    if (said) {
      const at = seconds(said[1]);
      if (at !== null) out.push({ kind: "said", at, text: said[2] });
      continue;
    }
    const seen = line.match(/^\*([^*].*[^*])\*$/);
    if (seen) out.push({ kind: "seen", text: seen[1] });
  }
  return out;
}

/** Where this learner stopped watching, kept in this browser only. Null when there is nothing worth resuming. */
export function resumeAt(store: Pick<Storage, "getItem"> | null, film: string, length: number | null): number | null {
  try {
    const t = Number(store?.getItem(KEY + film));
    if (!Number.isFinite(t) || t < EDGE) return null;
    if (length !== null && t > length - EDGE) return null;
    return t;
  } catch {
    return null;
  }
}
/** Saves the place, or forgets it near the start and the end. */
export function keepPlace(store: Pick<Storage, "setItem" | "removeItem"> | null, film: string, t: number, length: number | null) {
  try {
    if (t < EDGE || (length !== null && t > length - EDGE)) store?.removeItem(KEY + film);
    else store?.setItem(KEY + film, String(Math.round(t)));
  } catch {} // Private windows may refuse storage; the film still plays.
}
export const PLACE_PREFIX = KEY;

interface Connection {
  saveData?: boolean;
  effectiveType?: string;
}
/** The smaller file first when the browser asks to save data or the connection is slow. The learner can always switch. */
export function smallFirst(nav: { connection?: Connection } | null, narrow: boolean): boolean {
  const c = nav?.connection;
  if (c?.saveData) return true;
  if (c?.effectiveType && /(^|-)2g$|^3g$/.test(c.effectiveType)) return true;
  return narrow;
}
