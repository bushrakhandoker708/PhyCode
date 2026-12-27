import { useMemo } from "react";
import { usePhi, useQuill } from "@/components/Phi/PhiProvider";
import { useVoice } from "@/components/Phi/Voice";
import type { Companion } from "@/labs/three/quill";
import { level } from "@/phi/voice";

/** Phi's body in a 3D world of the Laboratory. It only looks on: nothing here can change a run. */
export function useCompanion(on: boolean, pose: Companion["pose"]): Companion | null {
  const quill = useQuill();
  const { open } = usePhi();
  const { speaking } = useVoice();
  const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const thrifty = typeof navigator !== "undefined" && Boolean((navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const away = !on || quill.hidden || calm || thrifty;
  return useMemo(() => (away ? null : { pose: speaking ? "explaining" : pose, draws: false, still: quill.quiet, tap: open, speaks: speaking ? level : null }), [away, speaking, pose, quill.quiet, open]);
}
