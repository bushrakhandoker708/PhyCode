import type { T } from "../phi/words.ts";

/**
 * What Phi may know about one moment of a film, and what it may change. Shared by all films.
 * The times come from the film itself (scenes.json, written by the film tools). The knowledge is written by hand and belongs to a scene by its id.
 */
export interface Timed {
  id: string;
  /** Seconds in the finished film. A scene ends where the next one begins. */
  start: number;
  end: number;
  /** One plain sentence: what is on the screen. */
  seen: string;
}
/** public/films/<film>/scenes.json */
export interface ScenesFile {
  film: string;
  length: number;
  scenes: Timed[];
}
export interface Quantity {
  symbol: string;
  name: T;
  unit: string;
}
/** One explanation that was written and checked by hand. Nothing else is ever said as a fact. */
export interface Note {
  id: string;
  /** Scenes in which this is shown. The first one is the source that the answer names. */
  scenes: string[];
  /** Ways to ask for it, for the word search. */
  asked: string[];
  say: T;
  simple: T;
  /** The picture that shows it: the triangle cut into rectangles. Without it, "show me" plays the scene again. */
  divide?: boolean;
  /** What to think about next. */
  ask?: T;
}
export interface Knowledge {
  film: string;
  title: string;
  /** Where the deeper lesson is. */
  lesson: { title: string; href: string };
  quantities: Quantity[];
  notes: Note[];
  scenes: Record<
    string,
    {
      concepts: string[];
      goal: string;
      before: string[];
      mistakes: string[];
      equations: string[];
      python?: string;
      /** What “why?” and “explain this” mean here. */
      note: string;
    }
  >;
}
