import Router from "next/router";
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { useQuill } from "./PhiProvider";
import { expected, hush, readByDevice, recorded, remark, SILENT, speak, stop, turnSound, voice, type Tongue } from "@/phi/voice";
import { t } from "@/phi/words";

export const useVoice = () => useSyncExternalStore(voice.subscribe, voice.now, () => SILENT);
// Another page is another subject: nothing is said into it.
if (typeof window !== "undefined") Router.events.on("routeChangeStart", (_: string, { shallow }: { shallow?: boolean } = {}) => void (shallow || stop()));

/** Reads each new answer while the sound is on. An answer that was already there when the panel opened stays silent. */
export function useReadAloud(id: number | undefined, lines: string[]) {
  const seen = useRef<number | null | undefined>(null);
  const now = useRef(lines);
  now.current = lines;
  useEffect(() => {
    if (seen.current === id) return;
    const opened = seen.current === null;
    seen.current = id;
    if (opened && !(id !== undefined && expected(id))) return;
    stop();
    if (id !== undefined) void speak(now.current);
  }, [id]);
  useEffect(() => () => {
    stop();
    seen.current = null;
  }, []);
}

/** One short line of Phi beside an experiment. It always stands there as text. With the voice on it is also said, once, unless Phi already speaks. */
export const PhiSays: React.FC<{ line: string; /** A discovery or an introduction: the small sound comes first. */ first?: boolean; silent?: boolean; className?: string }> = ({ line, first = false, silent, className = "" }) => {
  const { remarks } = useQuill();
  useVoice();
  useEffect(() => {
    if (silent || !remarks) return;
    remark(line, first);
    // The line is gone from the screen, so it is not said any more. An answer that is being said goes on.
    return () => hush(line);
  }, [line, remarks]);
  if (!remarks) return null;
  return <p className={`text-lg leading-snug ${className}`} data-testid="phi-says"><span className="font-semibold text-link">Phi: </span>{line}</p>;
};

/** Only for words that Phi's own voice has no recording of, and only while the voice is on. */
export const DeviceVoice: React.FC<{ lines: string[]; tongue: Tongue; className?: string }> = ({ lines, tongue, className = "" }) => {
  const now = useVoice();
  if (!now.on || now.speaking || !lines.length || !now.can[tongue] || recorded(lines, now) !== false) return null;
  return (
    <div className={`flex flex-wrap items-center gap-x-3 text-base text-muted ${className}`} data-testid="phi-device">
      <span>{t("Phi has no recording of this answer.", "এই উত্তরের রেকর্ড করা কণ্ঠ ফাই এর নেই।")[tongue]}</span>
      <button type="button" onClick={() => void readByDevice(lines, tongue)} className="min-h-[44px] text-left text-link underline underline-offset-4" data-testid="phi-device-read">
        {t("Read it with this device’s voice", "এই যন্ত্রের কণ্ঠে পড়ে শোনাও")[tongue]}
      </button>
    </div>
  );
};

/** Phi's voice on or off, and a way to stop it in the middle. Left out where nothing could be heard in the language. */
const Speaker: React.FC<{ on: boolean }> = ({ on }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9z" />
    {on ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="m17 9.5 5 5m0-5-5 5" />}
  </svg>
);
/** `small`: one square button that always stays beside the text field. While Phi speaks it stops, otherwise it turns the voice on or off. */
const VoiceButton: React.FC<{ lines: string[]; tongue: Tongue; className?: string; small?: boolean; /** An introduction: the small sound comes first. */ first?: boolean }> = ({ lines, tongue, className = "", small, first }) => {
  const { on, speaking, can, made } = useVoice();
  // The recordings are English.
  if (!can[tongue] && (tongue !== "en" || (made && !Object.keys(made).length))) return null;
  const turn = () => {
    turnSound(!on);
    if (!on) void speak(lines, { first });
  };
  if (small) {
    const name = speaking ? t("Stop the voice", "কণ্ঠ থামাও") : on ? t("Voice on", "কণ্ঠ চালু") : t("Voice off", "কণ্ঠ বন্ধ");
    return (
      <button type="button" onClick={speaking ? stop : turn} aria-label={name[tongue]} title={name[tongue]} {...(speaking ? {} : { "aria-pressed": on })} className={`flex h-12 w-12 shrink-0 items-center justify-center rounded border ${on ? "border-link text-link" : "border-line text-muted hover:border-link hover:text-link"} ${className}`} data-testid={speaking ? "phi-voice-stop" : "phi-voice-switch"}>
        {speaking ? <span aria-hidden="true" className="text-xl">■</span> : <Speaker on={on} />}
      </button>
    );
  }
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
        onClick={turn}
        className={`${button} ${on ? "border-link text-link" : "border-line text-muted hover:border-link hover:text-link"}`}
        data-testid="phi-voice-switch"
      >
        <Speaker on={on} />
        {on ? t("Voice on", "কণ্ঠ চালু")[tongue] : t("Voice off", "কণ্ঠ বন্ধ")[tongue]}
      </button>
    </span>
  );
};
export default VoiceButton;
