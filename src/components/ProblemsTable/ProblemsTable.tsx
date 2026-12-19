import Link from "next/link";
import React, { useEffect, useState } from "react";
import { AiFillYoutube } from "react-icons/ai";
import { BsCheckCircle } from "react-icons/bs";
import YouTube from "react-youtube";
import { useAuth } from "@/components/Auth/AuthProvider";
import StatusPanel from "@/components/Feedback/StatusPanel";
import Dialog from "@/components/Modals/Dialog";
import { firebaseConfigured } from "@/firebase/firebase";
import { describeLoad, useLoad } from "@/hooks/useLoad";
import { loadProblems, loadSolved } from "@/lib/problems";

const LEVEL: Record<string, string> = { Easy: "text-success", Medium: "text-goldenAmber", Hard: "text-danger" };

const ProblemsTable: React.FC = () => {
  const { user } = useAuth();
  const { status, data: problems, code, retry } = useLoad(firebaseConfigured ? loadProblems : null);
  const [solved, setSolved] = useState<string[] | null>([]);
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);
  const uid = user?.uid;

  useEffect(() => {
    let current = true;
    setSolved([]);
    if (uid)
      loadSolved(uid).then(
        (list) => current && setSolved(list),
        () => current && setSolved(null)
      );
    return () => {
      current = false;
    };
  }, [uid]);

  const failure = describeLoad(status, code, "problems");
  return (
    <div className="space-y-6">
      {failure && (
        <StatusPanel tone="error" title={failure.title} onRetry={retry} home={false} testId="problems-failure">
          <p>{failure.text}</p>
        </StatusPanel>
      )}
      {status === "empty" && (
        <StatusPanel title="No problems have been published yet" onRetry={retry} home={false} testId="problems-empty">
          <p>The exercise library loaded correctly, but it has no problems in it.</p>
        </StatusPanel>
      )}
      {(status === "initial" || status === "loading") && problems.length === 0 && (
        <div role="status" data-testid="problems-loading">
          <p className="mb-4 text-center text-muted">Connecting to the exercise library…</p>
          <div className="animate-pulse space-y-3" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((key) => (
              <div key={key} className="h-12 rounded-lg bg-surface" />
            ))}
          </div>
        </div>
      )}
      {solved === null && (
        <p role="status" className="text-center text-goldenAmber">
          We could not load your solved problems. Refresh to see them.
        </p>
      )}
      {problems.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line" tabIndex={0} role="region" aria-label="Problems">
          <table className="w-full min-w-[560px] bg-surface text-left text-sm">
            <thead className="border-b border-line text-xs uppercase text-muted">
              <tr>
                {["Status", "Title", "Difficulty", "Category", "Solution"].map((name) => (
                  <th key={name} scope="col" className="px-4 py-3 font-medium">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {problems.map((problem) => (
                <tr key={problem.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    {solved?.includes(problem.id) && (
                      <>
                        <BsCheckCircle className="text-success" size={18} aria-hidden="true" />
                        <span className="sr-only">Solved</span>
                      </>
                    )}
                  </td>
                  <th scope="row" className="px-4 py-1 text-base font-medium">
                    {problem.link ? (
                      <a href={problem.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-accent hover:underline">
                        {problem.title} <span className="sr-only">(new tab)</span>
                      </a>
                    ) : (
                      <Link href={`/problems/${encodeURIComponent(problem.id)}`} className="inline-flex min-h-[44px] items-center text-accent hover:underline">
                        {problem.title}
                      </Link>
                    )}
                  </th>
                  <td className={`px-4 py-3 ${LEVEL[problem.difficulty] ?? "text-muted"}`}>{problem.difficulty}</td>
                  <td className="px-4 py-3">{problem.category}</td>
                  <td className="px-4 py-1">
                    {problem.videoId ? (
                      <button
                        type="button"
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-softSilver hover:text-danger"
                        onClick={() => setVideo({ id: problem.videoId as string, title: problem.title })}
                        aria-label={`Watch the solution to ${problem.title}`}
                      >
                        <AiFillYoutube size={28} aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-muted">None yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {video && (
        <Dialog titleId="video-title" onClose={() => setVideo(null)}>
          <h2 id="video-title" className="mb-4 pr-10 text-lg font-semibold">
            {video.title}
          </h2>
          <YouTube videoId={video.id} loading="lazy" title={video.title} iframeClassName="aspect-video h-auto w-full" />
        </Dialog>
      )}
    </div>
  );
};

export default ProblemsTable;
