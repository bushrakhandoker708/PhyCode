import type { Reply } from "./brain.ts";
import type { FilmAnswer } from "./film.ts";

/**
 * What Phi is doing, as names for the character. They only describe the answer that was already made: they change no answer and know nothing about
 * what a student thinks. "phi.celebrating" comes from a checked answer control alone, never from a sentence, so no function here returns it.
 */
export const PHI_EVENTS = ["phi.listening", "phi.thinking", "phi.calculating", "phi.confused", "phi.explaining", "phi.discovered", "phi.celebrating", "phi.uncertain"] as const;
export type PhiEvent = (typeof PHI_EVENTS)[number];

/** Beside a film: a run on a copy or a new drive is calculating, an open question is uncertain, no checked answer is confused. */
export const eventOfFilm = (a: Pick<FilmAnswer, "kind" | "tells" | "predict" | "propose">): PhiEvent =>
  a.kind === "choose" ? "phi.uncertain" : a.propose?.do === "compare" || a.predict || (a.tells && a.tells !== "guess") ? "phi.calculating" : a.kind === "unknown" ? "phi.confused" : "phi.explaining";
/** In the normal talk. "discovery" there is set by the engine, after a real run. */
export const eventOfReply = (r: Pick<Reply, "mood" | "stuck" | "worked">): PhiEvent =>
  r.stuck ? "phi.confused" : r.mood === "discovery" ? "phi.discovered" : r.mood === "uncertain" ? "phi.uncertain" : r.worked ? "phi.calculating" : r.mood === "thinking" ? "phi.thinking" : r.mood === "awaiting" ? "phi.listening" : "phi.explaining";
/** Listen with window.addEventListener("phi.explaining", …). Without a window nothing happens. */
export const emitPhi = (name: PhiEvent) => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(name)); };
