/**
 * Quill, the picture of Phi: a small teal bird with a golden tail feather. Only the picture: what Phi says and checks does not change.
 * Off unless NEXT_PUBLIC_QUILL=1 at build time, so the old golden spiral comes back by leaving the flag out.
 */
import type { Mood } from "./brain.ts";

/** The ten poses, with the names of the character package (web/quill.mjs). */
export const POSES = ["ready", "curious", "thinking", "delighted", "surprised", "sleeping", "unsure", "wink", "explaining", "focused"] as const;
export type Pose = (typeof POSES)[number];
export const isPose = (x: unknown): x is Pose => typeof x === "string" && (POSES as readonly string[]).includes(x);
/** Bump the folder when the pictures change, so no browser keeps an old one. */
export const QUILL_PATH = "/quill/v1";
export const quillSrc = (pose: Pose | string) => `${QUILL_PATH}/${isPose(pose) ? pose : "ready"}.svg`;

export const quillOn = () => process.env.NEXT_PUBLIC_QUILL === "1";

/**
 * Phi's moods as poses. Only trusted states of the app reach here: a reply that is thinking, explaining or unsure.
 * Nothing here can smile at a crash: an error or a failed run asks to look closer (focused), never "delighted".
 */
export function moodToPose(mood: Mood | undefined): Pose {
  switch (mood) {
    case "thinking":
      return "thinking";
    case "explaining":
    case "revision":
      return "explaining";
    case "investigating":
    case "error":
      return "focused";
    case "awaiting":
      return "curious";
    case "discovery":
      return "surprised";
    case "uncertain":
    case "limited":
      return "unsure";
    case "offline":
      return "sleeping";
    default:
      return "ready";
  }
}

/** How the learner wants to see Phi. Kept on this device with Phi's other settings. */
export type Look = "bird" | "still" | "text";
export const LOOKS: { id: Look; name: string }[] = [
  { id: "bird", name: "Picture" },
  { id: "still", name: "Still and quiet" },
  { id: "text", name: "Text only" },
];
