import Link from "next/link";
import React, { useState } from "react";
import { AiFillYoutube } from "react-icons/ai";
import { BsCheckCircle, BsCircle, BsStarFill } from "react-icons/bs";
import YouTube from "react-youtube";
import StatusPanel from "@/components/Feedback/StatusPanel";
import Dialog from "@/components/Modals/Dialog";
import type { useLibrary } from "@/hooks/useLibrary";
import { describeLoad } from "@/hooks/useLoad";

const LEVEL: Record<string, string> = { Easy: "text-success", Medium: "text-amber", Hard: "text-danger" };

interface ProblemsTableProps {
  library: ReturnType<typeof useLibrary>["library"];
  solved: string[];
  starred: string[];
}

const ProblemsTable: React.FC<ProblemsTableProps> = ({ library, solved, starred }) => {
  const { status, data: problems, code, retry } = library;
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);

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
          <p className="mb-4 text-muted">Connecting to the exercise library…</p>
          <div className="animate-pulse space-y-3" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((key) => (
              <div key={key} className="h-12 rounded-lg bg-surface" />
            ))}
          </div>
        </div>
      )}
      {problems.length > 0 && (
        <div className="overflow-x-auto border-y border-line" tabIndex={0} role="region" aria-label="Problems">
          <table className="w-full min-w-[560px] text-left">
            <thead className="border-b border-line text-sm text-muted">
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
                <tr key={problem.id} className="border-b border-line transition-colors last:border-0 hover:bg-surface">
                  <td className="px-4 py-3">
                    {solved.includes(problem.id) ? (
                      <>
                        <BsCheckCircle className="text-success" size={20} aria-hidden="true" />
                        <span className="sr-only">Solved</span>
                      </>
                    ) : (
                      <BsCircle className="text-line" size={20} aria-hidden="true" />
                    )}
                  </td>
                  <th scope="row" className="px-4 py-1 font-heading text-2xl font-semibold">
                    {problem.link ? (
                      <a href={problem.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-ink underline-offset-4 hover:text-link hover:underline">
                        {problem.title} <span className="sr-only">(new tab)</span>
                      </a>
                    ) : (
                      <Link href={`/problems/${encodeURIComponent(problem.id)}`} className="inline-flex min-h-[44px] items-center text-ink underline-offset-4 hover:text-link hover:underline">
                        {problem.title}
                      </Link>
                    )}
                    {starred.includes(problem.id) && (
                      <span className="ml-2 inline-block align-middle text-amber">
                        <BsStarFill size={14} aria-hidden="true" />
                        <span className="sr-only">Starred</span>
                      </span>
                    )}
                  </th>
                  <td className={`px-4 py-3 ${LEVEL[problem.difficulty] ?? "text-muted"}`}>{problem.difficulty}</td>
                  <td className="px-4 py-3">{problem.category}</td>
                  <td className="px-4 py-1">
                    {problem.videoId ? (
                      <button
                        type="button"
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:text-danger"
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
