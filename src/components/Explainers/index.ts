import type { ComponentType } from "react";
import type { ExplainerProps } from "./Short";

/** Short moving explanations for someone new, by the id of the idea in src/problems/concepts.ts. No code and nothing to install. */
export const EXPLAINERS: Record<string, { title: string; minutes: number; load: () => Promise<{ default: ComponentType<ExplainerProps> }> }> = {
  squares: { title: "Why speed counts twice", minutes: 1, load: () => import("./Short").then((m) => ({ default: m.Energy })) },
  reaction: { title: "How a car stops", minutes: 2, load: () => import("./Short").then((m) => ({ default: m.Braking })) },
  "v-squared": { title: "How a car stops", minutes: 2, load: () => import("./Short").then((m) => ({ default: m.Braking })) },
  "binary-search": { title: "Halve what is left", minutes: 2, load: () => import("./Short").then((m) => ({ default: m.BinarySearch })) },
};
