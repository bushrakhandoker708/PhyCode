import type * as THREE from "three";
import type { Env } from "../../learn/expr.ts";
import type { Run } from "../physics.ts";
import type { Companion } from "./quill.ts";
import type { Shot, Stage } from "./stage.ts";

/** What a world has to show. The page owns all of it; a world only draws it. */
export interface Look {
  values: Env;
  run: Run;
  /** What the student expects, in the unit of the result. */
  guess: number | null;
  /** What the student expects of each body, where a world asks for two. */
  pair: [number | null, number | null];
  /** What the challenge asks for. */
  goal: number | null;
  /** How close is close enough. */
  within: number;
  /** Earlier tries, the last one first. */
  before: Run[];
  /** The student may see the outcome: after a try, or in free experiments. */
  open: boolean;
  /** Arrows and measures on the scene. */
  arrows: boolean;
  camera: string;
  /** Other words for the two marks, when a test of a coding problem is played. */
  names?: { goal: string; guess: string };
  /** The correct run, shown as a pale second body when the student compares. */
  other?: Run | null;
  /** What stands over that second body. */
  ghost?: string;
  /** Quill, the body of Phi. It shows what the run says and changes nothing. */
  quill?: Companion | null;
  /** The names of the runs stay beside their results at the end. */
  named?: boolean;
}
export interface Label {
  id: string;
  text: string;
  at: THREE.Vector3;
  tone?: "gold" | "plain" | "faint";
}
export interface World {
  set: (look: Look) => void;
  /** Draws the moment t. Returns true while something still moves by itself. */
  frame: (t: number, playing: boolean, dt: number) => boolean;
  shot: (t: number, playing: boolean) => Shot;
  labels: (t: number, playing: boolean) => Label[];
}
export interface Tell {
  change: (id: string, value: number) => void;
  guess: (value: number) => void;
  guess2: (value: number) => void;
  goal: (value: number) => void;
}
export type MakeWorld = (stage: Stage, tell: Tell) => Promise<World>;
