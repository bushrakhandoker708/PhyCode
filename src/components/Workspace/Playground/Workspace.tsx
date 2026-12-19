import React, { useEffect, useState } from "react";
import Confetti from "react-confetti";
import { AiFillDislike, AiFillLike, AiFillStar } from "react-icons/ai";
import { BsCheck2Circle } from "react-icons/bs";
import { TiStarOutline } from "react-icons/ti";
import Split from "react-split";
import { toast } from "react-toastify";
import { useSetRecoilState } from "recoil";
import { useReducedMotion } from "framer-motion";
import { authModalState } from "@/atoms/authModalAtom";
import { useAuth } from "@/components/Auth/AuthProvider";
import { useBusy } from "@/hooks/useBusy";
import useHasMounted from "@/hooks/useHasMounted";
import useWindowSize from "@/hooks/useWindowSize";
import { loadProgress, NO_PROGRESS, toggleStar, toggleVote, type Progress } from "@/lib/progress";
import type { Problem } from "./index";
import Playground from "./Playground";

const LEVEL: Record<string, string> = {
  easy: "border-success/50 text-success",
  medium: "border-goldenAmber/50 text-goldenAmber",
  hard: "border-danger/50 text-danger",
};
const ACTION = "inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-lg border px-3 disabled:opacity-60";

const Workspace: React.FC<{ problem: Problem }> = ({ problem }) => {
  const { user } = useAuth();
  const setAuthModal = useSetRecoilState(authModalState);
  const { width, height } = useWindowSize();
  const mounted = useHasMounted();
  const reducedMotion = useReducedMotion();
  const [progress, setProgress] = useState<Progress>(NO_PROGRESS);
  const [votes, setVotes] = useState({ likes: problem.likes, dislikes: problem.dislikes });
  const { busy: updating, start, stop } = useBusy();
  const [party, setParty] = useState(false);
  const uid = user?.uid;

  useEffect(() => {
    let current = true;
    setProgress(NO_PROGRESS);
    if (uid)
      loadProgress(uid, problem.id).then(
        (loaded) => current && setProgress(loaded),
        () => current && toast.error("We could not load your progress for this problem.")
      );
    return () => {
      current = false;
    };
  }, [uid, problem.id]);

  useEffect(() => {
    if (!party) return;
    const timer = setTimeout(() => setParty(false), 4000);
    return () => clearTimeout(timer);
  }, [party]);

  // The buttons change only after the server has stored the change.
  const change = async (action: (current: NonNullable<typeof user>) => Promise<void>) => {
    if (!user) return setAuthModal({ isOpen: true, type: "login" });
    if (!start()) return;
    try {
      await action(user);
    } catch {
      toast.error("We could not save that. Please try again.");
    } finally {
      stop();
    }
  };
  const vote = (kind: "like" | "dislike") =>
    change(async (current) => {
      const { liked, disliked, likes, dislikes } = await toggleVote(current, problem.id, kind);
      setProgress((prev) => ({ ...prev, liked, disliked }));
      setVotes({ likes, dislikes });
    });
  const star = () =>
    change(async (current) => {
      const starred = await toggleStar(current, problem.id);
      setProgress((prev) => ({ ...prev, starred }));
    });

  const on = (active: boolean) => (active ? "border-accent text-accent" : "border-line text-softSilver hover:border-accent hover:text-accent");
  const block = "overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-charcoalBlack p-3 font-mono text-sm";

  const description = (
    <section aria-label="Problem" className="min-w-0 bg-surface p-4 sm:p-6 lg:h-full lg:overflow-y-auto">
      <h1 className="flex flex-wrap items-center gap-3 text-2xl font-bold">
        {problem.title}
        {progress.solved && (
          <span className="inline-flex items-center gap-1 text-base font-medium text-success" data-testid="solved">
            <BsCheck2Circle aria-hidden="true" /> Solved
          </span>
        )}
      </h1>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <span className={`rounded-full border px-3 py-1 font-medium ${LEVEL[problem.difficulty.toLowerCase()] ?? "border-line text-muted"}`}>{problem.difficulty}</span>
        {[problem.category, ...problem.dsaTag, ...problem.phyTag].map((tag, index) => (
          <span key={`${tag}-${index}`} className="rounded-md bg-elevated px-2 py-1 text-muted">
            {tag}
          </span>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={() => vote("like")} disabled={updating} aria-pressed={progress.liked} aria-label={`Like, ${votes.likes} so far`} className={`${ACTION} ${on(progress.liked)}`}>
          <AiFillLike aria-hidden="true" /> {votes.likes}
        </button>
        <button type="button" onClick={() => vote("dislike")} disabled={updating} aria-pressed={progress.disliked} aria-label={`Dislike, ${votes.dislikes} so far`} className={`${ACTION} ${on(progress.disliked)}`}>
          <AiFillDislike aria-hidden="true" /> {votes.dislikes}
        </button>
        <button type="button" onClick={star} disabled={updating} aria-pressed={progress.starred} aria-label="Favourite" className={`${ACTION} ${on(progress.starred)}`}>
          {progress.starred ? <AiFillStar aria-hidden="true" /> : <TiStarOutline aria-hidden="true" />}
        </button>
      </div>

      <h2 className="mb-2 mt-6 text-lg font-medium text-accent">Problem</h2>
      <p className="whitespace-pre-wrap break-words leading-relaxed">{problem.problemStatement || "This problem has no description yet."}</p>
      {problem.constraints && (
        <>
          <h2 className="mb-2 mt-6 text-lg font-medium text-accent">Constraints</h2>
          <pre className={block}>{problem.constraints}</pre>
        </>
      )}
      {problem.examples.length > 0 && <h2 className="mb-2 mt-6 text-lg font-medium text-accent">Examples</h2>}
      <div className="space-y-4">
        {problem.examples.map((example, index) => (
          <section key={example.id} className="space-y-2 rounded-lg border border-line p-4" aria-label={`Example ${index + 1}`}>
            <p className="text-sm text-muted">Input</p>
            <pre className={block}>{example.inputText}</pre>
            <p className="text-sm text-muted">Output</p>
            <pre className={block}>{example.outputText}</pre>
            {example.explanation && <p className="text-sm text-muted">{example.explanation}</p>}
          </section>
        ))}
      </div>
    </section>
  );
  const editor = (
    <Playground
      problem={problem}
      onSolved={() => {
        setProgress((prev) => ({ ...prev, solved: true }));
        setParty(!reducedMotion);
      }}
    />
  );

  return (
    <main className="min-h-0 flex-1">
      {party && <Confetti width={width} height={height} numberOfPieces={300} recycle={false} gravity={0.3} />}
      {mounted && width >= 1024 ? (
        <Split className="flex h-full" sizes={[50, 50]} minSize={360} gutterSize={8} snapOffset={0}>
          {description}
          <div className="min-w-0">{editor}</div>
        </Split>
      ) : (
        <>
          {description}
          {mounted && <div className="h-[85vh] min-h-[560px]">{editor}</div>}
        </>
      )}
    </main>
  );
};

export default Workspace;
