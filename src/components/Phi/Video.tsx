import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { placeOn } from "@/learn/paths";
import { lengthOf, recommend, type Wish } from "@/learn/videos";
import { problem } from "@/problems/catalog";
import { useProblems } from "@/problems/store";
import { usePhiState } from "./PhiProvider";

const TIMES = [5, 10, 20];
const LEVELS = { 1: "Good to start with", 2: "School level", 3: "Goes deeper" } as const;
const key = (owner: string) => `phycode-videos-v1:${owner}`;

/**
 * One video, chosen from the reviewed list for this learner, with the reasons. Nothing is asked from YouTube before the button is pressed,
 * it never plays by itself, and there is always a normal link beside it.
 */
export const WatchNext: React.FC<{
  /** A topic of videos.json, or a lesson, formula or problem id. */
  topic: string;
  minutes?: number;
  /** A fact Phi has just confirmed with the learner. */
  because?: string;
  /** In Phi's narrow panel. */
  small?: boolean;
}> = ({ topic, minutes: asked, because, small }) => {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const { settings } = usePhiState();
  const here = useRouter().asPath.split(/[?#]/)[0];
  const { data, ready } = useProblems();
  const [seen, setSeen] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [minutes, setMinutes] = useState<number | undefined>(asked);
  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    if (loading) return;
    try {
      const old = JSON.parse(localStorage.getItem(key(owner)) ?? "[]");
      setSeen(Array.isArray(old) ? old.filter((id) => typeof id === "string") : []);
    } catch {}
  }, [owner, loading]);
  useEffect(() => {
    setLoaded(null);
    setSkipped([]);
  }, [topic]);

  const pick = useMemo(() => {
    const wish: Wish = {
      here, minutes, because,
      level: settings.depth === "simple" ? 1 : settings.depth === "school" ? undefined : 3,
      bengali: settings.language === "bn" || settings.language === "both",
      // The learner's own record is used only when Phi may use it. A mistake that was repaired is not a reason any more.
      seen: settings.personal ? seen : [],
      skip: skipped,
      mistakes: settings.personal && ready ? Object.values(data.mistakes ?? {}).filter((m) => !m.repairedAt).map((m) => ({ id: m.id, title: problem(m.id)?.title ?? m.id })) : [],
    };
    return recommend(topic, wish);
  }, [topic, here, minutes, because, settings, seen, skipped, data, ready]);
  const place = placeOn(topic) ?? placeOn(pick?.topic.id);
  if (!pick) return null;
  const { video, reasons, other, then } = pick;
  const open = loaded === video.id;
  const load = () => {
    setLoaded(video.id);
    const next = [...seen.filter((id) => id !== video.id), video.id].slice(-60);
    try {
      localStorage.setItem(key(owner), JSON.stringify(next));
    } catch {} // `seen` stays as it was, so the choice does not change under the student's hands.
  };
  const text = small ? "text-base" : "text-lg";
  return (
    <section className={`${small ? "mt-3 p-3" : "p-5 sm:p-6"} rounded-lg border border-line bg-elevated/80`} aria-label="A video for this" data-testid="watch-next" data-video={video.id}>
      <p className="text-sm font-semibold uppercase tracking-wider text-link">Watch next · {pick.topic.name}</p>
      <h3 className={`${small ? "text-xl" : "text-2xl"} mt-1 leading-snug`}>{video.title}</h3>
      <p className="mt-1 text-base text-muted">
        {video.channel} · {lengthOf(video)} min · {LEVELS[video.level]}
      </p>
      <p className={`${text} mt-3 font-semibold`}>Why this one</p>
      <ul className={`${text} list-disc space-y-1 pl-5`} data-testid="watch-why">
        {reasons.map((reason) => <li key={reason}>{reason}</li>)}
      </ul>
      <p className="mt-2 text-sm text-muted" data-testid="watch-checked">
        {video.read ? "Checked: its transcript was read." : "Checked: only its page (title, channel, length). Nobody here has read the transcript."}
      </p>
      {open ? (
        <div className="mt-3 aspect-video w-full overflow-hidden rounded bg-black">
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${video.id}`}
            title={video.title}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            data-testid="watch-player"
          />
        </div>
      ) : (
        <div className="mt-3">
          <button type="button" className={small ? secondaryAction : primaryAction} onClick={load} data-testid="watch-load">
            Load the video
          </button>
          <p className="mt-1 text-sm text-muted">This connects you to YouTube. It won&apos;t start by itself.</p>
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-5">
        <a className="inline-flex min-h-[44px] items-center text-link underline underline-offset-4" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer noopener" data-testid="watch-link">
          Open it on YouTube ↗
        </a>
        {other && (
          <button type="button" className="min-h-[44px] text-link underline underline-offset-4" onClick={() => setSkipped((old) => [...old, video.id])} data-testid="watch-other">
            Show me another one
          </button>
        )}
      </div>
      <fieldset className="mt-1 flex flex-wrap items-center gap-2">
        <legend className="float-left mr-2 text-base text-muted">Time you have:</legend>
        {[undefined, ...TIMES].map((time) => (
          <button key={time ?? "any"} type="button" aria-pressed={minutes === time} className={`min-h-[44px] min-w-[44px] rounded border px-3 ${minutes === time ? "border-action font-semibold text-link" : "border-line"}`} onClick={() => setMinutes(time)} data-testid={`watch-time-${time ?? "any"}`}>
            {time ? `${time} min` : "Any"}
          </button>
        ))}
      </fieldset>
      {then && (
        <div className="mt-4 rounded bg-paper p-4" data-testid="watch-then">
          <p className={`${text} font-semibold`}>{open ? "After watching, try it" : "Then try it yourself"}</p>
          <p className={text}>{then.text}</p>
          <Link href={then.href} className="inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4">
            Try it →
          </Link>
        </div>
      )}
      {place?.next && (
        <p className={`${text} mt-3`} data-testid="watch-leads">
          <span className="font-semibold">Where this leads: </span>
          <Link href={place.next.href} className="text-link underline underline-offset-4">{place.next.name}</Link>. {place.next.why}
        </p>
      )}
    </section>
  );
};

/** One path from physics to algorithms, with the learner's place on it and the reason for the next step. */
export const PathLine: React.FC<{ at: string }> = ({ at }) => {
  const place = placeOn(at);
  if (!place) return null;
  const { path, step, next } = place;
  return (
    <nav aria-label={path.name} className="space-y-2" data-testid="path-line">
      <p className="text-sm font-semibold uppercase tracking-wider text-link">{path.name}</p>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg">
        {path.steps.map((one, i) => (
          <li key={one.id} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="text-muted">→</span>}
            {one.id === step.id ? <strong aria-current="step">{one.name}</strong> : <Link href={one.href} className="inline-flex min-h-[44px] items-center text-link underline underline-offset-4">{one.name}</Link>}
            <span className="text-sm text-muted">{one.kind}</span>
          </li>
        ))}
      </ol>
      {next && <p className="text-lg"><span className="font-semibold">Why {next.name.toLowerCase()} comes next: </span>{next.why}</p>}
    </nav>
  );
};
export default WatchNext;
