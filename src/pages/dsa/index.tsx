import Head from "next/head";
import Link from "next/link";
import React, { useMemo, useState } from "react";
import { FaYoutube } from "react-icons/fa";
import { FiChevronDown, FiGithub, FiSearch } from "react-icons/fi";
import StatusPanel, { secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import savedOutline from "@/data/outline.json";
import { describeLoad, useLoad } from "@/hooks/useLoad";
import { firebaseConfigured } from "@/firebase/firebase";
import { DIFFICULTIES, githubUrl, loadTopics, LOCAL_LESSONS, nodeHref, parseTopic, REPO_URL, youtubeUrl, type Difficulty, type Topic, type TopicNode } from "@/lib/topics";

const LEVEL_STYLE: Record<Difficulty, string> = {
  Beginner: "border-success/50 text-success",
  Intermediate: "border-amber/50 text-amber",
  Advanced: "border-danger/50 text-danger",
};
const CARD = "sheet border border-line";
const CONTROL = "min-h-[48px] rounded border border-[#8D824F] bg-surface px-4 text-ink";

const OUTLINE: Topic[] = savedOutline.map((topic) => {
  const withFiles = (node: { children?: unknown }): Record<string, unknown> => ({
    ...node,
    files: (node.children as { children?: unknown }[] | undefined)?.map(withFiles),
  });
  return parseTopic(topic.slug, withFiles(topic));
});

const SourceLinks: React.FC<{ node: TopicNode }> = ({ node }) => {
  const code = githubUrl(node.githubPath);
  const video = youtubeUrl(node.youtubePath);
  const style = "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink hover:border-link hover:text-link";
  return (
    <>
      {code && (
        <a href={code} target="_blank" rel="noopener noreferrer" className={style} aria-label={`${node.title}: code on GitHub (new tab)`}>
          <FiGithub className="h-5 w-5" aria-hidden="true" />
        </a>
      )}
      {video && (
        <a href={video} target="_blank" rel="noopener noreferrer" className={style} aria-label={`${node.title}: video on YouTube (new tab)`}>
          <FaYoutube className="h-5 w-5" aria-hidden="true" />
        </a>
      )}
    </>
  );
};

/** One roadmap line. A line with items below it opens and closes, any other line is a link. */
const NodeRow: React.FC<{ node: TopicNode; offline: boolean }> = ({ node, offline }) => {
  const [open, setOpen] = useState(false);
  const href = offline ? LOCAL_LESSONS[node.slug] ?? null : nodeHref(node);
  const row = "flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left";
  return (
    <li>
      <div className="flex items-center gap-2">
        {node.children && !(offline && href) ? (
          <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`${row} font-medium text-ink hover:bg-elevated hover:text-link`}>
            <FiChevronDown className={`h-5 w-5 shrink-0 transition-transform ${open ? "" : "-rotate-90"}`} aria-hidden="true" />
            <span className="break-words">{node.title}</span>
          </button>
        ) : href ? (
          <Link href={href} className={`${row} text-accent underline-offset-4 hover:bg-elevated hover:underline`}>
            <span className="break-words">{node.title}</span>
            {offline && <span className="shrink-0 rounded border border-success/50 px-2 py-0.5 text-xs text-success">Ready offline</span>}
          </Link>
        ) : (
          <span className={`${row} text-muted`}>{node.title}</span>
        )}
        {!offline && <SourceLinks node={node} />}
      </div>
      {open && node.children && <NodeList nodes={node.children} offline={offline} />}
    </li>
  );
};

const NodeList: React.FC<{ nodes: TopicNode[]; offline: boolean }> = ({ nodes, offline }) => (
  <ul className="ml-3 mt-1 space-y-1 border-l border-line pl-2 sm:ml-5 sm:pl-3">
    {nodes.map((node, index) => (
      <NodeRow key={`${node.slug}-${index}`} node={node} offline={offline} />
    ))}
  </ul>
);

/** A chapter of the syllabus. A thin line joins it to the next one. */
const TopicCard: React.FC<{ topic: Topic; number: number; offline: boolean }> = ({ topic, number, offline }) => {
  const [open, setOpen] = useState(false);
  const href = offline ? LOCAL_LESSONS[topic.slug] ?? null : nodeHref(topic);
  const listId = `topic-${topic.id}`;
  return (
    <li className="relative pb-10" data-testid="topic-card">
      <span className="absolute bottom-0 left-6 top-14 w-px bg-line sm:left-8" aria-hidden="true" />
      <div className="flex gap-4 sm:gap-7">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#ADA783] bg-paper font-heading text-3xl leading-none text-heading lining-nums sm:h-16 sm:w-16 sm:text-4xl" aria-hidden="true">
          {number}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 flex-1 break-words text-3xl leading-tight sm:text-4xl">
              {topic.children ? (
                <button type="button" aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)} className="flex min-h-[44px] w-full items-center gap-2 text-left hover:text-link">
                  <span>{topic.title}</span>
                  <FiChevronDown className={`h-6 w-6 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
              ) : href ? (
                <Link href={href} className="flex min-h-[44px] items-center hover:text-link">
                  {topic.title}
                </Link>
              ) : (
                <span className="flex min-h-[44px] items-center">{topic.title}</span>
              )}
            </h3>
            {!offline && (
              <div className="flex gap-2">
                <SourceLinks node={topic} />
              </div>
            )}
          </div>
          {topic.blurb && <p className="mt-1 text-muted">{topic.blurb}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
            <span className={`rounded border px-2.5 py-0.5 font-medium ${LEVEL_STYLE[topic.difficulty]}`}>{topic.difficulty}</span>
            {topic.estHours > 0 && <span>About {topic.estHours} hours</span>}
            {topic.children && <span>{topic.children.length === 1 ? "1 subtopic" : `${topic.children.length} subtopics`}</span>}
          </div>
        </div>
      </div>
      <div id={listId} className="relative pl-12 sm:pl-[4.75rem]">{open && topic.children && <NodeList nodes={topic.children} offline={offline} />}</div>
    </li>
  );
};

const Skeleton = () => (
  <div role="status" data-testid="dsa-loading">
    <p className="mb-4 text-muted">Loading your DSA roadmap…</p>
    <div className="animate-pulse space-y-4" aria-hidden="true">
      {[0, 1, 2, 3].map((key) => (
        <div key={key} className={`${CARD} flex gap-4 p-6`}>
          <div className="h-11 w-11 rounded-full bg-elevated" />
          <div className="flex-1 space-y-3">
            <div className="h-5 w-1/3 rounded bg-elevated" />
            <div className="h-4 w-2/3 rounded bg-elevated" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

export default function DsaRoadmap() {
  const { status, data, code, retry } = useLoad(firebaseConfigured ? loadTopics : null);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<"All" | Difficulty>("All");
  const [sort, setSort] = useState<"recommended" | "time" | "difficulty">("recommended");
  const [wantOutline, setWantOutline] = useState(false);

  const failure = describeLoad(status, code, "topics");
  const offline = wantOutline && data.length === 0 && (Boolean(failure) || status === "empty");
  const topics = offline ? OUTLINE : data;

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase();
    return topics
      .filter((topic) => (level === "All" || topic.difficulty === level) && `${topic.title} ${topic.blurb}`.toLowerCase().includes(words))
      .sort((a, b) =>
        sort === "time"
          ? a.estHours - b.estHours
          : sort === "difficulty"
          ? DIFFICULTIES.indexOf(a.difficulty) - DIFFICULTIES.indexOf(b.difficulty) || a.serial - b.serial
          : a.serial - b.serial
      );
  }, [topics, search, level, sort]);

  const hours = topics.reduce((sum, topic) => sum + topic.estHours, 0);
  const loading = status === "initial" || status === "loading";

  return (
    <div className="relative min-h-screen font-sans text-ink">
      <Head>
        <title>DSA roadmap - PhyCode</title>
      </Head>
      <Navbar />

      <div className="relative z-10 px-5 py-12 sm:px-10 xl:px-14">
        <header className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-6xl leading-[0.95] md:text-8xl">DSA Mastery</h1>
            <p className="mt-4 text-lg text-ink">Learn data structures and algorithms in order, from your first loop to dynamic programming.</p>
          </div>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={`${secondaryAction} gap-2`}>
            <FiGithub className="h-5 w-5" aria-hidden="true" />
            Code repository
          </a>
        </header>

        <div className="mt-8 flex flex-wrap gap-3">
          <label className={`${CONTROL} flex min-w-[220px] flex-1 items-center max-sm:basis-full gap-3 focus-within:border-accent`}>
            <FiSearch className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
            <span className="sr-only">Search topics</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search topics" className="min-h-[46px] w-full bg-transparent text-ink placeholder-muted" />
          </label>
          <select aria-label="Level" value={level} onChange={(e) => setLevel(e.target.value as typeof level)} className={`${CONTROL} max-sm:flex-1`}>
            <option value="All">All levels</option>
            {DIFFICULTIES.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
          <select aria-label="Order" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className={`${CONTROL} max-sm:flex-1`}>
            <option value="recommended">Recommended order</option>
            <option value="time">Shortest first</option>
            <option value="difficulty">Easiest first</option>
          </select>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <main>
            <h2 className="mb-2 text-4xl">Your learning path</h2>
            <div className="space-y-6">
              {failure && (
                <StatusPanel tone="error" title={failure.title} onRetry={retry} testId="dsa-failure">
                  <p>{failure.text}</p>
                  {data.length > 0 && <p>The topics below are from your last successful load.</p>}
                </StatusPanel>
              )}
              {status === "empty" && (
                <StatusPanel title="No topics have been published yet" onRetry={retry} testId="dsa-empty">
                  <p>The roadmap loaded correctly, but it has no topics in it.</p>
                </StatusPanel>
              )}
              {loading && data.length === 0 && <Skeleton />}
              {loading && data.length > 0 && (
                <p role="status" className="text-muted">
                  Refreshing topics…
                </p>
              )}

              {(failure || status === "empty") && data.length === 0 && (
                <button type="button" className={secondaryAction} aria-pressed={offline} onClick={() => setWantOutline(!wantOutline)}>
                  {offline ? "Hide the offline outline" : "Show the offline outline"}
                </button>
              )}
              {offline && (
                <p className="rounded border border-link/60 bg-surface p-4 text-ink" data-testid="outline-label">
                  Offline outline. These topic names are saved with the app. They are not your live roadmap, and only lessons marked “Ready offline” can be opened.
                </p>
              )}

              {topics.length > 0 && (
                <p className="text-muted">
                  {topics.length} topics, about {hours} hours
                </p>
              )}
              {topics.length > 0 && shown.length === 0 && (
                <div className={`${CARD} p-6`} role="status">
                  <p>No topic matches your search.</p>
                  <button type="button" className={`${secondaryAction} mt-4`} onClick={() => (setSearch(""), setLevel("All"))}>
                    Clear search
                  </button>
                </div>
              )}
              <ol className="items-start gap-x-14 pt-4 2xl:grid 2xl:grid-cols-2">
                {shown.map((topic, index) => (
                  <TopicCard key={topic.id} topic={topic} number={topic.serial < 999 ? topic.serial : index + 1} offline={offline} />
                ))}
              </ol>
            </div>
          </main>

          <aside className="page h-fit border-l border-line px-6 lg:sticky lg:top-24">
            <section className="border-t border-line py-7 first:border-0">
              <h2 className="text-2xl">Suggested plan</h2>
              <ol className="mt-4 space-y-3 text-muted">
                <li><strong className="text-accent">Weeks 1–3.</strong> Arrays, strings and linked lists.</li>
                <li><strong className="text-success">Weeks 4–7.</strong> Trees, graphs and sorting.</li>
                <li><strong className="text-heading">Week 8 on.</strong> Dynamic programming and segment trees.</li>
              </ol>
            </section>
            <section className="border-t border-line py-7 first:border-0">
              <h2 className="text-2xl">How to use this page</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-muted">
                <li>Select a topic to see its subtopics.</li>
                <li>Select a lesson to read it.</li>
                <li>The GitHub button opens the source code.</li>
              </ul>
            </section>
            <section className="border-t border-line py-7 first:border-0">
              <h2 className="text-2xl">Gravity Lab</h2>
              <p className="mt-2 text-muted">Test a program against physics. No account needed.</p>
              <a href="/gravity.html" className={`${secondaryAction} mt-4`}>
                Open the lab
              </a>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
