import type { ComponentType } from "react";
import type { ExplainerProps } from "./Frame";

/** Short moving explanations for someone new, by the id of the idea in src/problems/concepts.ts. No code and nothing to install. */
export const EXPLAINERS: Record<string, { title: string; minutes: number; load: () => Promise<{ default: ComponentType<ExplainerProps> }> }> = {
  squares: { title: "Why speed counts twice", minutes: 1, load: () => import("./Energy") },
  reaction: { title: "How a car stops", minutes: 2, load: () => import("./Braking") },
  "v-squared": { title: "How a car stops", minutes: 2, load: () => import("./Braking") },
  "binary-search": { title: "Halve what is left", minutes: 2, load: () => import("./BinarySearch") },
};
