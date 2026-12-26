import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { SILENT, speak, stop, turnSound, voice, type Tongue } from "@/phi/voice";
import { t } from "@/phi/words";

export const useVoice = () => useSyncExternalStore(voice.subscribe, voice.now, () => SILENT);

/** Reads each new answer while the sound is on. An answer that was already there when the panel opened stays silent. */
export function useReadAloud(id: number | undefined, lines: string[], tongue: Tongue) {
  const seen = useRef(id);
  const now = useRef({ lines, tongue });
  now.current = { lines, tongue };
  useEffect(() => {
    if (seen.current === id) return;
    seen.current = id;
    stop();
    if (id !== undefined) void speak(now.current.lines, now.current.tongue);
  }, [id]);
  useEffect(() => stop, []);
}

/** Phi's voice on or off, and a way to stop it in the middle. Left out where this device has no voice for the language. */
const VoiceButton: React.FC<{ lines: string[]; tongue: Tongue; className?: string }> = ({ lines, tongue, className = "" }) => {
  const { on, speaking, can } = useVoice();
  if (!can[tongue]) return null;
  const button = "inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3 text-base font-medium";
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 ${className}`} data-testid="phi-voice" data-speaking={speaking}>
      {speaking && (
        <button type="button" onClick={stop} className={`${button} border-link text-link`} data-testid="phi-voice-stop">
          <span aria-hidden="true">■</span>{t("Stop", "থামাও")[tongue]}
        </button>
      )}
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          turnSound(!on);
          if (!on) void speak(lines, tongue);
        }}
        className={`${button} ${on ? "border-link text-link" : "border-line text-muted hover:border-link hover:text-link"}`}
        data-testid="phi-voice-switch"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9v6h4l5 4V5L8 9z" />
          {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9.5 5 5m0-5-5 5" />}
        </svg>
        {on ? t("Voice on", "কণ্ঠ চালু")[tongue] : t("Voice off", "কণ্ঠ বন্ধ")[tongue]}
      </button>
    </span>
  );
};
export default VoiceButton;
