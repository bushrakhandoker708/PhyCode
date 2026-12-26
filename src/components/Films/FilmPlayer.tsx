import React, { useEffect, useRef, useState } from "react";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import type { FilmFolder } from "@/films/folder";
import PhiMoment from "./PhiMoment";
import { clock, keepPlace, resumeAt, smallFirst } from "@/films/player";

const QUIET = "inline-flex min-h-[44px] items-center rounded-md px-3 font-semibold text-link underline decoration-2 underline-offset-4 hover:text-heading";

const store = () => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

/**
 * A plain film: a poster until the learner presses play, so nothing is downloaded before then; captions;
 * a transcript whose times jump the film; a smaller file for phones and slow connections; and the place
 * where the learner stopped, kept in this browser. `onAsk` lets a page add a question about the moment on screen.
 */
const FilmPlayer: React.FC<{ film: FilmFolder; onAsk?: (at: number) => void }> = ({ film, onAsk }) => {
  const video = useRef<HTMLVideoElement>(null);
  const [small, setSmall] = useState(false);
  const [open, setOpen] = useState(false);
  const [resumed, setResumed] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(0);
  const pending = useRef<{ at: number; play: boolean } | null>(null);

  useEffect(() => {
    if (film.small) setSmall(smallFirst(navigator as { connection?: { saveData?: boolean; effectiveType?: string } }, window.matchMedia("(max-width: 640px)").matches));
  }, [film.small]);

  // The place is saved when the learner pauses, seeks or leaves, not on every frame.
  const keep = () => {
    const v = video.current;
    if (v && v.currentTime > 0) keepPlace(store(), film.name, v.currentTime, film.length ?? (Number.isFinite(v.duration) ? v.duration : null));
  };
  useEffect(() => {
    const leave = () => keep();
    window.addEventListener("pagehide", leave);
    return () => (leave(), window.removeEventListener("pagehide", leave));
  });

  const start = () => {
    setOpen(true);
    const at = resumeAt(store(), film.name, film.length);
    pending.current = { at: at ?? 0, play: true };
    setResumed(at);
  };
  const loaded = () => {
    const v = video.current;
    const p = pending.current;
    if (!v || !p) return;
    pending.current = null;
    if (p.at) v.currentTime = p.at;
    if (p.play) v.play().catch(() => {}); // A browser may refuse to play by itself; the controls are there.
  };
  const jump = (at: number) => {
    const v = video.current;
    if (!open || !v) {
      setOpen(true);
      pending.current = { at, play: true };
      return;
    }
    v.currentTime = at;
    v.play().catch(() => {});
  };
  const switchFile = () => {
    const v = video.current;
    pending.current = { at: v?.currentTime ?? 0, play: Boolean(v && !v.paused) };
    setSmall((s) => !s);
  };

  const src = small && film.small ? film.small : film.wide;
  return (
    <figure className="space-y-3" data-testid="film-player" data-film={film.name}>
      <div className="relative overflow-hidden rounded-lg bg-[#04060a]">
        {open ? (
          <video
            ref={video}
            key={src}
            src={src}
            poster={film.poster ?? undefined}
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={loaded}
            onPause={keep}
            onSeeked={keep}
            onEnded={keep}
            onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
            onError={() => setFailed(true)}
            className="aspect-video w-full"
            aria-label={film.title}
            data-testid="film-player-video"
          >
            {film.captions && <track kind="captions" srcLang="en" label="English" src={film.captions} default />}
          </video>
        ) : (
          <button type="button" onClick={start} className="group relative block aspect-video w-full" aria-label={`Play the film: ${film.title}`} data-testid="film-player-start">
            {film.poster ? <img src={film.poster} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" /> : <span className="absolute inset-0 bg-gradient-to-br from-[#1b2214] to-[#04060a]" />}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex h-20 w-20 items-center justify-center rounded-full bg-action text-onAction shadow-lg transition group-hover:scale-105 group-focus-visible:scale-105" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="ml-1 h-9 w-9" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              </span>
            </span>
            {film.length !== null && <span className="absolute bottom-3 right-3 rounded bg-black/70 px-2 py-1 font-mono text-sm text-white">{clock(film.length)}</span>}
          </button>
        )}
      </div>
      <figcaption className="space-y-2">
        {open && !failed && <PhiMoment film={film.name} now={now} video={video} />}
        {failed && <p role="alert" className="text-danger">This film could not be loaded. Check the connection, or read the transcript below.</p>}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          {resumed !== null && (
            <p className="text-muted" role="status" data-testid="film-player-resumed">
              Carrying on from {clock(resumed)}.{" "}
              <button type="button" className={QUIET} onClick={() => (setResumed(null), jump(0))} data-testid="film-player-restart">Start again</button>
            </p>
          )}
          {film.small && (
            <button type="button" className={QUIET} onClick={switchFile} aria-pressed={small} data-testid="film-player-small">
              {small ? "Smaller file is on (uses less data)" : "Use the smaller file (less data)"}
            </button>
          )}
          {onAsk && open && (
            <button type="button" className={secondaryAction} onClick={() => onAsk(video.current?.currentTime ?? now)} data-testid="film-player-ask">
              Ask about this moment ({clock(now)})
            </button>
          )}
        </div>
        {film.transcript.length > 0 && (
          <details className="rounded-lg border border-line p-4" data-testid="film-player-transcript">
            <summary className="cursor-pointer font-semibold">Read the transcript</summary>
            <div className="mt-3 space-y-3 leading-relaxed">
              {film.transcript.map((p, i) =>
                p.kind === "said" ? (
                  <p key={i}>
                    <button type="button" className="mr-2 font-mono text-link underline underline-offset-4" onClick={() => jump(p.at)} aria-label={`Play from ${clock(p.at)}`}>{clock(p.at)}</button>
                    {p.text}
                  </p>
                ) : (
                  <p key={i} className="italic text-muted">{p.text}</p>
                ),
              )}
            </div>
          </details>
        )}
      </figcaption>
    </figure>
  );
};
export default FilmPlayer;
