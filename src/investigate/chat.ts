import { t, type T } from "../phi/words.ts";
import type { Experiment } from "./propose.ts";

/** What stands in the place of the film while Phi shows something. */
export type Stage = { kind: "film" } | { kind: "cars" } | { kind: "slices"; parts: number } | { kind: "maths" } | { kind: "code" };
/** What the page needs from an answer of Phi. The film and the launches each have their own way to understand a question. */
export interface Answer {
  says: T[];
  lang: "en" | "bn";
  /** Phi's own notes for the next question. The page only hands them back. */
  talk: unknown;
  propose?: unknown;
  /** The learner proposed an explanation, and the two runs decide whether it fits. */
  verdict?: "right" | "wrong" | "open";
  maths?: { left: string; right: string; note?: T }[];
  challenge?: { title: string; href: string };
  choose?: { label: T; text: string }[];
  source?: { title: string; start: number };
}
export interface Entry<E = Experiment> {
  id: number;
  asked: string;
  answer?: Answer;
  /** The answer could not be made at all. */
  failed?: boolean;
  /** The action was refused, and why. */
  refused?: T;
  experiment?: E;
  /** What the learner said would happen, before the run. */
  guess?: string;
  /** The experiment that waits for this prediction. */
  pending?: E;
}
/** One talk beside a film or a launch. It lives with its page, so it is still there after a replay or a drive of one's own, until the page closes. */
export interface Chat<E = Experiment> {
  open: boolean;
  /** The second of the film that the talk is about. Without a film, 0. */
  at: number;
  entries: Entry<E>[];
  talk: unknown;
  lang: "en" | "bn";
  experiment: E | null;
  /** The experiments before this one, so that one step can be taken back. */
  past: E[];
  stage: Stage;
  /** The number that the learner tapped, open for a new value. */
  edit?: string | null;
  /** A question that a checkpoint of the film asks for the learner. */
  wish: string | null;
}
export const CHAT: Chat = { open: false, at: 0, entries: [], talk: null, lang: "en", experiment: null, past: [], stage: { kind: "film" }, wish: null };
export const FILM_NAME = t("As in the film", "ভিডিওর মতো");
/** A number keeps its unit, and a small calculation stays on one line. */
export const tight = (s: string) => s.replace(/(\d) ([·=+]) (?=\d)/g, "$1\u00a0$2\u00a0").replace(/(\d) (?=(?:m|s|km|MJ|times|গুণ)(?:[^a-z]|$))/g, "$1\u00a0");
/** Seconds as the film shows them: 0:43. */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
