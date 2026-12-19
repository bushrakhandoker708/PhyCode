import Head from "next/head";
import Link from "next/link";
import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { FiGithub } from "react-icons/fi";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import { githubUrl, youtubeUrl, type ArticleResult } from "@/lib/topics";

type Block = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" || typeof value === "number" ? String(value) : "");
const webUrl = (value: unknown) => (/^(https:\/\/|\/(?!\/))/.test(text(value)) ? text(value) : null);

const CodeBlock: React.FC<{ block: Block }> = ({ block }) => {
  const [note, setNote] = useState("");
  const code = text(block.content);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setNote("Copied");
    } catch {
      setNote("Copy failed. Select the code instead.");
    }
  };
  return (
    <figure className="night my-8 overflow-hidden border border-line bg-paper text-ink">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-elevated px-4 py-3">
        <span className="font-semibold">
          {text(block.title) || "Code example"}
          {text(block.language) && <span className="ml-3 rounded bg-paper px-2 py-1 font-mono text-xs text-muted">{text(block.language).toUpperCase()}</span>}
        </span>
        <button type="button" onClick={copy} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-heading hover:bg-paper">
          {note === "Copied" ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
          <span aria-live="polite">{note || "Copy code"}</span>
        </button>
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-ink sm:p-6">
        <code>{code}</code>
      </pre>
    </figure>
  );
};

/** Draws one stored block. Unknown or damaged blocks are skipped, so the rest can still be read. */
function renderBlock(raw: unknown, index: number): React.ReactNode {
  if (!raw || typeof raw !== "object") return null;
  const block = raw as Block;
  switch (block.type) {
    case "paragraph":
      return (
        <p key={index} className="my-6 max-w-[68ch] whitespace-pre-line text-lg leading-relaxed">
          {text(block.content)}
        </p>
      );
    case "heading": {
      const level = Math.min(4, Math.max(2, Number(block.level) || 2));
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      const size = level === 2 ? "mt-14 text-4xl" : level === 3 ? "mt-10 text-3xl" : "mt-8 text-2xl";
      return (
        <Tag key={index} className={`mb-4 ${size}`}>
          {text(block.content)}
        </Tag>
      );
    }
    case "code":
      return <CodeBlock key={index} block={block} />;
    case "image": {
      const src = webUrl(block.src);
      if (!src) return null;
      return (
        <figure key={index} className="my-8 overflow-hidden rounded-2xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element -- the host is stored with the article and is not known in advance */}
          <img src={src} alt={text(block.alt)} className="h-auto w-full" loading="lazy" />
          {text(block.caption) && <figcaption className="bg-surface px-4 py-3 text-center text-sm text-muted">{text(block.caption)}</figcaption>}
        </figure>
      );
    }
    case "video": {
      const url = youtubeUrl(text(block.src)) ?? youtubeUrl(text(block.content));
      return (
        <section key={index} className="my-8 rounded-2xl border border-line bg-surface p-6">
          <h3 className="text-2xl">{text(block.title) || "Video"}</h3>
          {text(block.description) && <p className="mt-2 text-muted">{text(block.description)}</p>}
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className={`${secondaryAction} mt-4 gap-2`}>
              <FaYoutube className="h-5 w-5" aria-hidden="true" /> Watch on YouTube <span className="sr-only">(new tab)</span>
            </a>
          ) : (
            <p className="mt-4 text-muted">This video has no link yet.</p>
          )}
        </section>
      );
    }
    case "list":
      return (
        <ul key={index} className="my-6 list-disc space-y-3 pl-6 text-lg leading-relaxed marker:text-accent">
          {(Array.isArray(block.items) ? block.items : []).map((item, at) => (
            <li key={at}>{text(item)}</li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}

const ArticleView: React.FC<ArticleResult> = ({ article, prev, next }) => {
  const code = githubUrl(article.githubPath);
  const video = youtubeUrl(article.youtubePath);
  const blocks = article.content.map(renderBlock).filter(Boolean);
  return (
    <div className="relative min-h-screen text-ink">
      <Head>
        <title>{`${article.title} - PhyCode`}</title>
      </Head>
      <Navbar />
      <main className="page reading min-h-screen px-5 pb-20 pt-8 sm:px-10 xl:px-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
        <nav aria-label="Breadcrumb">
          <Link href="/dsa" className="inline-flex min-h-[44px] items-center gap-2 font-medium text-link hover:underline">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" /> All topics
          </Link>
        </nav>
        <h1 className="mt-4 break-words text-5xl leading-none lg:text-[clamp(2.25rem,3vw,3.75rem)]">{article.title}</h1>
        {(code || video) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {code && (
              <a href={code} target="_blank" rel="noopener noreferrer" className={`${secondaryAction} gap-2`}>
                <FiGithub className="h-5 w-5" aria-hidden="true" /> View code <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">(new tab)</span>
              </a>
            )}
            {video && (
              <a href={video} target="_blank" rel="noopener noreferrer" className={`${secondaryAction} gap-2`}>
                <FaYoutube className="h-5 w-5" aria-hidden="true" /> Watch video <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">(new tab)</span>
              </a>
            )}
          </div>
        )}
        </div>
        <div className="min-w-0">
        <article className="mt-8 lg:mt-3">
          {blocks.length > 0 ? (
            blocks
          ) : (
            <p role="status" data-testid="article-empty" className="rounded-2xl border border-line bg-surface p-6 text-lg">
              This article has not been written yet.
            </p>
          )}
        </article>
        <nav aria-label="Articles" className="mt-16 flex flex-col justify-between gap-6 border-t border-line pt-8 sm:flex-row">
          {prev ? (
            <Link href={`/dsa/article/${prev.slug}`} className="flex min-h-[44px] items-center gap-3 hover:text-link">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              <span>
                <span className="block text-sm text-muted">Previous</span>
                {prev.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={`/dsa/article/${next.slug}`} className="flex min-h-[44px] items-center gap-3 sm:text-right hover:text-link">
              <span>
                <span className="block text-sm text-muted">Next</span>
                {next.title}
              </span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
        </nav>
        </div>
      </main>
    </div>
  );
};

export default ArticleView;
