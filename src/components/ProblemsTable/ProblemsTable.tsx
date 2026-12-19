import Link from "next/link";
import React, { useState } from "react";
import { AiFillYoutube } from "react-icons/ai";
import { BsCheckCircle, BsCircle, BsStarFill } from "react-icons/bs";
import YouTube from "react-youtube";
import StatusPanel from "@/components/Feedback/StatusPanel";
import Dialog from "@/components/Modals/Dialog";
import type { useLibrary } from "@/hooks/useLibrary";
import { describeLoad } from "@/hooks/useLoad";

const LEVELS = ["Easy", "Medium", "Hard"];
const LEVEL: Record<string, string> = { Easy: "text-success", Medium: "text-amber", Hard: "text-danger" };
const CONTROL = "min-h-[48px] rounded border border-[#8D824F] bg-surface px-4 text-ink";

/** The word carries the meaning. The three marks repeat it. */
const Difficulty: React.FC<{ level: string }> = ({ level }) => (
  <span className={`inline-flex items-center gap-2.5 font-medium ${LEVEL[level] ?? "text-muted"}`}>
    {LEVELS.includes(level) && (
      <svg viewBox="0 0 26 8" className="h-2 w-[26px]" aria-hidden="true">
        {LEVELS.map((name, i) => (
          <circle key={name} cx={4 + 9 * i} cy="4" r="3" fill={i <= LEVELS.indexOf(level) ? "currentColor" : "none"} stroke="currentColor" />
        ))}
      </svg>
    )}
    {level}
  </span>
);

interface ProblemsTableProps {
  library: ReturnType<typeof useLibrary>["library"];
  solved: string[];
  starred: string[];
}

const ProblemsTable: React.FC<ProblemsTableProps> = ({ library, solved, starred }) => {
  const { status, data: problems, code, retry } = library;
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [state, setState] = useState("");
  const [video, setVideo] = useState<{ id: string; title: string } | null>(null);

  const wanted = search.trim().toLowerCase();
  const shown = problems.filter(
    (problem) =>
      `${problem.title} ${problem.category}`.toLowerCase().includes(wanted) &&
      (!level || problem.difficulty === level) &&
      (!state || (state === "starred" ? starred.includes(problem.id) : solved.includes(problem.id) === (state === "solved")))
  );
  const failure = describeLoad(status, code, "problems");
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
        <div>
          <h2 id="problems" className="text-5xl leading-none sm:text-6xl">
            Problems
          </h2>
          {problems.length > 0 && (
            <p className="mt-3 text-lg text-muted" role="status">
              {shown.length === problems.length ? `${problems.length} in the library` : `${shown.length} of ${problems.length} shown`}
            </p>
          )}
        </div>
        {problems.length > 0 && (
          <div className="flex w-full flex-wrap gap-3 lg:w-auto">
            <input type="search" aria-label="Search problems" placeholder="Search problems" value={search} onChange={(event) => setSearch(event.target.value)} className={`${CONTROL} w-full placeholder:text-muted sm:w-72`} />
            <select aria-label="Difficulty" value={level} onChange={(event) => setLevel(event.target.value)} className={`${CONTROL} max-sm:flex-1`}>
              <option value="">All levels</option>
              {LEVELS.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <select aria-label="Progress" value={state} onChange={(event) => setState(event.target.value)} className={`${CONTROL} max-sm:flex-1`}>
              <option value="">All problems</option>
              <option value="open">Not solved</option>
              <option value="solved">Solved</option>
              <option value="starred">Starred</option>
            </select>
          </div>
        )}
      </div>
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
      {problems.length > 0 && shown.length === 0 && (
        <div className="border-y border-line py-10">
          <p className="text-lg">No problem matches.</p>
          <button
            type="button"
            className="mt-2 min-h-[44px] font-semibold text-link underline underline-offset-4"
            onClick={() => {
              setSearch("");
              setLevel("");
              setState("");
            }}
          >
            Show all problems
          </button>
        </div>
      )}
      {shown.length > 0 && (
        <div className="overflow-x-auto border-y border-line" tabIndex={0} role="region" aria-label="Problems">
          <table className="w-full sm:min-w-[640px] text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr>
                {["Status", "Title", "Difficulty", "Category", "Solution"].map((name) => (
                  <th key={name} scope="col" className={`px-4 py-3 font-medium first:pl-0 ${["Difficulty", "Category", "Solution"].includes(name) ? "max-sm:hidden" : ""}`}>
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((problem) => (
                <tr key={problem.id} className="border-b border-line transition-colors last:border-0 hover:bg-surface">
                  <td className="py-5 pr-4">
                    <span className={`inline-flex items-center gap-2.5 ${solved.includes(problem.id) ? "text-success" : "text-muted"}`}>
                      {solved.includes(problem.id) ? <BsCheckCircle size={20} aria-hidden="true" /> : <BsCircle size={20} aria-hidden="true" />}
                      {solved.includes(problem.id) ? "Solved" : "Open"}
                    </span>
                  </td>
                  <th scope="row" className="px-4 py-1 font-heading text-[1.7rem] font-semibold leading-tight">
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
                    {/* On a phone the other columns fold under the title. */}
                    <span className="block pb-3 font-sans text-sm font-normal sm:hidden">
                      <Difficulty level={problem.difficulty} /> <span className="ml-3 text-muted">{problem.category}</span>
                      {problem.videoId && (
                        <button type="button" className="ml-3 min-h-[36px] font-medium text-link underline underline-offset-4" onClick={() => setVideo({ id: problem.videoId as string, title: problem.title })} aria-label={`Watch the solution to ${problem.title}`}>
                          Solution
                        </button>
                      )}
                    </span>
                  </th>
                  <td className="px-4 py-5 max-sm:hidden">
                    <Difficulty level={problem.difficulty} />
                  </td>
                  <td className="px-4 py-5 max-sm:hidden">{problem.category}</td>
                  <td className="px-4 py-1 max-sm:hidden">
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
