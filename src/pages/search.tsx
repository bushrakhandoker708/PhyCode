import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import SearchBox from "@/components/Learn/SearchBox";
import { KNOWN_QUESTIONS, search } from "@/learn/search";
import { useLearn } from "@/learn/store";

export default function SearchPage() {
  const { query, isReady } = useRouter();
  const { data } = useLearn();
  const text = String(query.q ?? "").slice(0, 200);
  const hits = search(text, data);
  return (
    <LearnFrame title="Search">
      {isReady && <SearchBox key={text} start={text} className="w-full max-w-2xl" />}
      {text && (
        <p className="mt-6 text-muted" role="status">
          {hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"} for “${text}”` : `Nothing here matches “${text}”.`}
        </p>
      )}
      {hits.length > 0 ? (
        <ul className="mt-4 max-w-4xl" data-testid="hits">
          {hits.map((hit, i) => (
            <li key={`${hit.kind}${hit.title}${i}`} className="border-t border-line">
              {/* The lab is a separate document, so it needs a plain link. */}
              <HitLink href={hit.href}>
                <span className="text-sm text-link">{hit.kind}</span>
                <span className="block font-heading text-2xl group-hover:text-link">{hit.title}</span>
                <span className="block text-muted">{hit.text}</span>
              </HitLink>
            </li>
          ))}
        </ul>
      ) : (
        <section className="mt-8">
          <h2 className="text-3xl">{text ? "Try one of these" : "Questions PhyCode can answer"}</h2>
          <ul className="mt-3">
            {KNOWN_QUESTIONS.map((question) => (
              <li key={question}>
                <Link href={`/search?q=${encodeURIComponent(question)}`} className={TEXT_LINK}>
                  {question}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </LearnFrame>
  );
}

const HitLink: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => {
  const look = "group block py-4";
  return href.endsWith(".html") ? <a href={href} className={look}>{children}</a> : <Link href={href} className={look}>{children}</Link>;
};
