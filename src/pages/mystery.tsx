import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import React, { useEffect, useMemo, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import DailyCase, { loadDaily } from "@/components/Mystery/DailyCase";
import MysteryScene, { useClock } from "@/components/Mystery/MysteryScene";
import { FIRST_CASE, caseOf, cleanProgress, solved } from "@/learn/daily-cases";
import { dateOfDay, dayNumber, mysteryForDay, readDay, shareText } from "@/learn/mysteries";

/** Guesses stay in this browser only. Nothing is sent anywhere. */
const KEY = "phycode-mystery-v1";
type Saved = Record<string, { guess: number; right: boolean }>;
const load = (): Saved => {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
};

/** A picture of how it went, never the answer. */
function drawResult(day: number, right: boolean): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const g = canvas.getContext("2d");
  if (!g) return Promise.resolve(null);
  const gradient = g.createLinearGradient(0, 0, 0, 1350);
  gradient.addColorStop(0, "#26261a");
  gradient.addColorStop(1, "#16160b");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 1080, 1350);
  // A small golden-angle sunflower: the brand, drawn with the same rule as the flower.
  for (let n = 0; n < 420; n++) {
    const r = 9 * Math.sqrt(n);
    const a = n * 2.39996;
    g.beginPath();
    g.arc(540 + r * Math.cos(a), 470 + r * Math.sin(a), right ? 7 : 4, 0, Math.PI * 2);
    g.fillStyle = n % 2 ? "#e2b943" : "#b98e2a";
    g.fill();
  }
  g.textAlign = "center";
  g.fillStyle = "#efe4bf";
  g.font = "600 44px system-ui, sans-serif";
  g.fillText(`PhyCode mystery #${day}`, 540, 150);
  g.font = "600 86px Georgia, serif";
  g.fillStyle = right ? "#e2b943" : "#efe4bf";
  g.fillText(right ? "I guessed it." : "It fooled me.", 540, 860);
  g.font = "44px system-ui, sans-serif";
  g.fillStyle = "#c8c19e";
  g.fillText("Can you?", 540, 950);
  g.font = "36px system-ui, sans-serif";
  g.fillText(`${location.host}/mystery?day=${day}`, 540, 1230);
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

const Mystery: React.FC = () => {
  const router = useRouter();
  const [today, setToday] = useState(0);
  const [saved, setSaved] = useState<Saved>({});
  const [playing, setPlaying] = useState(false);
  const [note, setNote] = useState("");
  const [cases, setCases] = useState<number[]>([]);
  const readCases = () => setCases(Object.entries(loadDaily()).filter(([, x]) => solved(cleanProgress(x))).map(([n]) => Number(n)));
  useEffect(() => {
    setToday(dayNumber());
    setSaved(load());
    readCases();
  }, []);
  const day = today && router.isReady ? readDay(router.query.day, today) : 0;
  // From 24 December 2026 every day has a case with experiments. Earlier days keep their guessing question.
  const daily = useMemo(() => (day >= FIRST_CASE ? caseOf(day) : null), [day]);
  const mystery = day && !daily ? mysteryForDay(day) : null;
  const mine = day ? saved[String(day)] : undefined;
  const { t, done } = useClock(playing, mystery?.scene ?? "drop");
  useEffect(() => {
    setPlaying(Boolean(mine));
    setNote("");
  }, [day]); // eslint-disable-line react-hooks/exhaustive-deps

  const guess = (choice: number) => {
    if (!mystery || mine) return;
    const next = { ...load(), [String(day)]: { guess: choice, right: choice === mystery.right } };
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
    setPlaying(true);
  };
  const replay = () => {
    setPlaying(false);
    requestAnimationFrame(() => setPlaying(true));
  };
  const share = async () => {
    if (!mine) return;
    const url = `${location.origin}/mystery?day=${day}`;
    const text = shareText(day, mine.right);
    try {
      const blob = await drawResult(day, mine.right);
      const file = blob && new File([blob], `phycode-mystery-${day}.png`, { type: "image/png" });
      if (file && navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text: `${text}\n${url}` });
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNote("Copied. Paste it to a friend.");
    } catch (error) {
      if ((error as Error)?.name !== "AbortError") setNote("Sharing did not work here. Copy the address from the address bar instead.");
    }
  };
  const save = async () => {
    if (!mine) return;
    const blob = await drawResult(day, mine.right);
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `phycode-mystery-${day}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const archive = today ? Array.from({ length: Math.min(6, today - 1) }, (_, i) => today - 1 - i) : [];
  const revealed = Boolean(mine) && done;

  return (
    <LearnFrame title={daily ? `Daily #${String(daily.number).padStart(3, "0")}` : day ? `Mystery #${day}` : "Today's mystery"} compact>
      <Head>
        <meta property="og:title" content="Today's PhyCode mystery" />
        <meta property="og:description" content="Something looks impossible. Find the hidden difference with as few experiments as you can. No account needed." />
        <meta property="og:image" content="/og/mystery.png" />
        <meta name="twitter:card" content="summary_large_image" />
      </Head>
      {daily ? (
        <DailyCase case={daily} onChange={readCases} />
      ) : !mystery ? (
        <p className="text-muted">Loading today&apos;s mystery…</p>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(18rem,1fr)] lg:items-start">
          <div className="overflow-hidden rounded-lg bg-paper/80 p-2 sm:p-4">
            <MysteryScene scene={mystery.scene} t={t} label={mystery.question} />
          </div>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-link">
              {day === today ? "Today" : dateOfDay(day).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
            </p>
            <h2 className="mt-2 font-heading text-3xl leading-tight sm:text-4xl" data-testid="mystery-question">
              {mystery.question}
            </h2>
            <div className="mt-5 grid gap-3" role="group" aria-label="Your guess">
              {mystery.options.map((option, i) => {
                const chosen = mine?.guess === i;
                const isRight = revealed && i === mystery.right;
                return (
                  <button
                    key={option}
                    type="button"
                    disabled={Boolean(mine)}
                    aria-pressed={chosen}
                    onClick={() => guess(i)}
                    data-testid="mystery-option"
                    className={`min-h-[52px] rounded-lg border-2 px-4 py-3 text-left text-lg transition-transform duration-150 active:scale-[0.97] ${
                      isRight ? "border-success bg-success/15" : chosen ? "border-action bg-action/10" : "border-line bg-surface/80 hover:border-action enabled:hover:-translate-y-0.5"
                    } disabled:cursor-default`}
                  >
                    {option}
                    {isRight && <span className="float-right text-success">✓</span>}
                    {chosen && !isRight && revealed && <span className="float-right text-muted">your guess</span>}
                  </button>
                );
              })}
            </div>
            {mine && !revealed && (
              <p className="mt-4 text-muted" aria-live="polite">
                Watch…
              </p>
            )}
            {revealed && (
              <div className="pop mt-5" aria-live="polite" data-testid="mystery-result">
                <p className={`font-heading text-3xl ${mine!.right ? "text-link" : ""}`}>{mine!.right ? "You saw it coming." : "Surprised?"}</p>
                <p className="mt-2 text-lg">{mystery.why}</p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="button" className={primaryAction} onClick={share} data-testid="mystery-share">
                    Challenge a friend
                  </button>
                  <button type="button" className={secondaryAction} onClick={replay}>
                    Watch again
                  </button>
                </div>
                {note && (
                  <p className="mt-2 text-sm text-muted" role="status">
                    {note}
                  </p>
                )}
                <details className="mt-5">
                  <summary className="min-h-[44px] cursor-pointer py-2 text-link">Show me the maths</summary>
                  <ul className="mt-1 space-y-1 font-mono text-sm">
                    {mystery.maths.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm text-muted">Assumes: {mystery.assume}</p>
                  {mystery.deeper && (
                    <Link href={mystery.deeper.href} className={TEXT_LINK}>
                      {mystery.deeper.label} →
                    </Link>
                  )}
                  <button type="button" className="ml-4 inline-flex min-h-[44px] items-center text-sm text-muted underline underline-offset-4" onClick={save}>
                    Save the result picture
                  </button>
                </details>
              </div>
            )}
          </div>
        </div>
      )}
      {archive.length > 0 && (
        <nav className="mx-auto mt-14 max-w-5xl" aria-label="Earlier mysteries">
          <p className="text-sm text-muted">Missed one? Nothing is lost.</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {archive.map((n) => (
              <li key={n}>
                <Link href={`/mystery?day=${n}`} className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border px-3 ${n === day ? "border-action text-link" : "border-line hover:border-action"}`}>
                  {n >= FIRST_CASE ? `Daily #${String(n - FIRST_CASE + 1).padStart(3, "0")}` : `#${n}`}
                  {cases.includes(n) && <span className="ml-1 text-xs text-muted">✓</span>}
                  {saved[String(n)] && <span className="ml-1 text-xs text-muted">{saved[String(n)].right ? "🌻" : "🌱"}</span>}
                </Link>
              </li>
            ))}
            {day !== today && (
              <li>
                <Link href="/mystery" className="inline-flex min-h-[44px] items-center px-3 text-link underline underline-offset-4">
                  Today
                </Link>
              </li>
            )}
          </ul>
        </nav>
      )}
    </LearnFrame>
  );
};

export default Mystery;
