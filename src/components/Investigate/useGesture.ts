import { useEffect, useState } from "react";
import type { Gesture } from "@/investigate/quillState";
import type { Pose } from "@/phi/quill";

/** How long one gesture lasts in the model: two seconds. */
const GESTURE = 2100;
/** The pose for now. A new gesture ends the old one at once, and a page that is left takes its timer with it. */
export function useGesture(g: Gesture): Pose {
  const [past, setPast] = useState<string | null>(null);
  const { key, then } = g;
  useEffect(() => {
    if (!then) return;
    const timer = setTimeout(() => setPast(key), GESTURE);
    return () => clearTimeout(timer);
  }, [key, then]);
  return then && past === key ? then : g.pose;
}
