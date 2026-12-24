import { duelOf, judge, type Duel } from "./duels.ts";

/**
 * A challenge travels inside its own link, behind the #, so no server ever sees or keeps it.
 * It holds the kind of challenge, the seed, a name if one was given, and what the code gave back. The code itself is not in it.
 */
export interface Challenge {
  duel: Duel;
  seed: number;
  name: string;
  packed: unknown;
}
export const LAST_SEED = 999999;
const LONGEST = 12000;

const NOT_A_NAME = new RegExp("[^\\p{L}\\p{M}\\p{N} .'_-]", "gu");
/** Letters, digits and simple signs of any language, at most 24 of them. */
export const cleanName = (x: unknown) => (typeof x === "string" ? x.normalize("NFC").replace(NOT_A_NAME, "").replace(/\s+/g, " ").trim().slice(0, 24) : "");

export function writeLink({ duel, seed, name, packed }: Challenge): string {
  const bytes = new TextEncoder().encode(JSON.stringify([1, duel.id, seed, cleanName(name), packed]));
  let raw = "";
  bytes.forEach((b) => (raw += String.fromCharCode(b)));
  return btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
/** Null for anything that is not a whole challenge with a solution that counts. */
export function readLink(hash: string): Challenge | null {
  const text = hash.replace(/^#/, "");
  if (!text || text.length > LONGEST || /[^\w-]/.test(text)) return null;
  try {
    const raw = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    const [version, id, seed, name, packed] = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    const duel = duelOf(id);
    if (version !== 1 || !duel || !Number.isInteger(seed) || seed < 1 || seed > LAST_SEED) return null;
    if (!judge(duel, seed, packed).ok) return null;
    return { duel, seed, name: cleanName(name), packed };
  } catch {
    return null;
  }
}
