import type { ComponentType } from "react";
import type { OpenProps, PlayProps, StoryProps } from "./types";

/** The pictures of each model lesson, loaded only on its own page. */
export const PICTURES: Record<string, () => Promise<{ Open: ComponentType<OpenProps>; Play: ComponentType<PlayProps>; Story: ComponentType<StoryProps> }>> = {
  "kinetic-energy": () => import("./Energy").then((m) => ({ Open: m.EnergyOpen, Play: m.EnergyPlay, Story: m.EnergyStory })),
  braking: () => import("./Braking").then((m) => ({ Open: m.BrakingOpen, Play: m.BrakingPlay, Story: m.BrakingStory })),
  "binary-search": () => import("./Search").then((m) => ({ Open: m.SearchOpen, Play: m.SearchPlay, Story: m.SearchStory })),
};
