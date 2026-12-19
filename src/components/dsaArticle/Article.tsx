import Head from "next/head";
import Link from "next/link";
import React, { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Copy, ExternalLink } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { FiGithub } from "react-icons/fi";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import Particles from "@/components/particles/particles";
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
    <figure className="my-8 overflow-hidden rounded-2xl border border-line bg-charcoalBlack">
      <figcaption className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-elevated px-4 py-3">
        <span className="font-semibold">
          {text(block.title) || "Code example"}
          {text(block.language) && <span className="ml-3 rounded bg-charcoalBlack px-2 py-1 font-mono text-xs text-muted">{text(block.language).toUpperCase()}</span>}
        </span>
        <button type="button" onClick={copy} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-goldenAmber hover:bg-charcoalBlack">
          {note === "Copied" ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
          <span aria-live="polite">{note || "Copy code"}</span>
        </button>
      </figcaption>
      <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-softSilver sm:p-6">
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
        <p key={index} className="my-6 whitespace-pre-line text-lg leading-relaxed">
          {text(block.content)}
        </p>
      );
    case "heading": {
      const level = Math.min(4, Math.max(2, Number(block.level) || 2));
      const Tag = `h${level}` as "h2" | "h3" | "h4";
      const size = level === 2 ? "mt-12 text-3xl" : level === 3 ? "mt-10 text-2xl" : "mt-8 text-xl";
      return (
        <Tag key={index} className={`mb-4 font-heading font-bold text-goldenAmber ${size}`}>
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
          <h3 className="text-xl font-bold">{text(block.title) || "Video"}</h3>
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
    <div className="relative min-h-screen bg-charcoalBlack text-softSilver">
      <Head>
        <title>{`${article.title} - PhyCode`}</title>
      </Head>
      <Particles quiet />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
        <nav aria-label="Breadcrumb">
          <Link href="/dsa" className="inline-flex min-h-[44px] items-center gap-2 font-medium text-accent hover:underline">
            <ArrowLeft className="h-5 w-5" aria-hidden="true" /> All topics
          </Link>
        </nav>
        <h1 className="mt-4 break-words font-heading text-4xl font-bold text-goldenAmber lg:text-5xl">{article.title}</h1>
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
        <article className="mt-8">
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
            <Link href={`/dsa/article/${prev.slug}`} className="flex min-h-[44px] items-center gap-3 hover:text-goldenAmber">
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
            <Link href={`/dsa/article/${next.slug}`} className="flex min-h-[44px] items-center gap-3 sm:text-right hover:text-goldenAmber">
              <span>
                <span className="block text-sm text-muted">Next</span>
                {next.title}
              </span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
        </nav>
      </main>
    </div>
  );
};

export default ArticleView;
