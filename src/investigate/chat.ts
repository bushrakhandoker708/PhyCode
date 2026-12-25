import type { FilmAnswer, FilmTalk } from "../phi/film.ts";
import { t, type T } from "../phi/words.ts";
import type { Experiment } from "./propose.ts";

/** What stands in the place of the film while Phi shows something. */
export type Stage = { kind: "film" } | { kind: "cars" } | { kind: "slices"; parts: number } | { kind: "maths" };
export interface Entry {
  id: number;
  asked: string;
  answer?: FilmAnswer;
  /** The answer could not be made at all. */
  failed?: boolean;
  /** The action was refused, and why. */
  refused?: T;
  experiment?: Experiment;
}
/** One talk beside a film. It lives with the film, so it is still there after a replay or a drive of one's own, until the page closes. */
export interface Chat {
  open: boolean;
  /** The second of the film that the talk is about. */
  at: number;
  entries: Entry[];
  talk: FilmTalk | null;
  lang: "en" | "bn";
  experiment: Experiment | null;
  stage: Stage;
  /** A question that a checkpoint of the film asks for the learner. */
  wish: string | null;
}
export const CHAT: Chat = { open: false, at: 0, entries: [], talk: null, lang: "en", experiment: null, stage: { kind: "film" }, wish: null };
export const FILM_NAME = t("As in the film", "ভিডিওর মতো");
/** Seconds as the film shows them: 0:43. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
