import Link from "next/link";
import { useRouter } from "next/router";
import React from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import SearchBox from "@/components/Learn/SearchBox";
import { discover, INVESTIGATIONS, WAY_LABEL, waysOf } from "@/learn/discover";
import { search } from "@/learn/search";
import { useLearn } from "@/learn/store";

export default function SearchPage() {
  const { query } = useRouter();
  const { data } = useLearn();
  const text = String(query.q ?? "").slice(0, 200);
  const found = text ? discover(text) : null;
  // The older search over chapters, equations, notes and mistakes, for what the index of questions does not cover.
  const hits = text ? search(text, data).filter((hit) => !found?.places.some((p) => p.href === hit.href)) : [];
  const answer = found?.sure ? found.answer : undefined;
  const best = found?.sure && !answer ? found.places[0] : undefined;
  const explained = found?.sure ? found.explained : undefined;
  // Without an answer or a page that may help, the neighbours share only a word with the question, so they are not shown.
  const others = (found && (found.sure || found.maybe) ? found.places : []).filter((p) => p.href !== (answer ? `/why/${answer.id}` : (best?.href ?? found?.maybe?.href)));
  return (
    <LearnFrame title="Search" path={[{ name: "Learn", href: "/learn" }]} compact>
      <SearchBox key={text} start={text} className="w-full max-w-2xl" big />
      {found && found.heard.length > 0 && (
        <p className="mt-3 text-muted" data-testid="search-heard">
          Read as: {found.heard.join(", ")}
        </p>
      )}

      {answer && (
        <article className="mt-8 max-w-4xl rounded-lg bg-surface/85 p-5 sm:p-8" data-testid="search-answer" aria-labelledby="answer-title">
          <h2 id="answer-title" className="text-4xl leading-tight">
            {answer.question}
          </h2>
          <p className="mt-4 text-xl leading-relaxed">{answer.answer}</p>
          <p className="mt-2 text-sm text-muted">
            From {answer.sources.slice(0, 2).map((s) => s.who).filter((who, i, all) => all.indexOf(who) === i).join(" and ")}
            {answer.sources.length > 2 ? ` and ${answer.sources.length - 2} more` : ""}.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Ways to explore it">
            {waysOf(answer).map((way) => (
              <li key={way}>
                <Link href={`/why/${answer.id}#${way}`} className={`${secondaryAction} !min-h-[40px] !px-4 !py-1 text-base`}>
                  {WAY_LABEL[way]}
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/why/${answer.id}`} className={`${primaryAction} mt-6`} data-testid="search-open">
            Start the investigation →
          </Link>
        </article>
      )}

      {found?.choices && (
        <p className="mt-6 max-w-4xl text-lg" data-testid="search-choices">
          Your question could mean two things. Did you mean{" "}
          {found.choices.map((choice, i) => (
            <React.Fragment key={choice.href}>
              {i > 0 && " or "}
              <PlainLink href={choice.href} inline>
                {choice.title}
              </PlainLink>
            </React.Fragment>
          ))}
          ?
        </p>
      )}

      {explained && (
        <article className="mt-8 max-w-4xl rounded-lg bg-surface/85 p-5 sm:p-8" data-testid="search-explained" aria-labelledby="explained-title">
          <h2 id="explained-title" className="text-3xl first-letter:uppercase">
            {explained.title}
          </h2>
          <p className="mt-3 text-xl leading-relaxed">{explained.text}</p>
          <p className="mt-2 text-sm text-muted">
            {explained.exact ? "A written PhyCode answer." : "This explains the subject. It may not cover every part of your question."} {explained.href && <PlainLink href={explained.href} inline>Read more</PlainLink>}
          </p>
        </article>
      )}

      {best && (
        <article className="mt-8 max-w-4xl rounded-lg bg-surface/85 p-5 sm:p-8" data-testid="search-best">
          <p className="text-sm font-semibold uppercase tracking-wider text-link">{explained ? "Try it yourself" : "Best match on PhyCode"}</p>
          <h2 className="mt-1 text-3xl">{best.title}</h2>
          <p className="mt-2 text-lg">{best.what}</p>
          <Link href={best.href} className={`${primaryAction} mt-4`}>
            Open it →
          </Link>
        </article>
      )}

      {found && !found.sure && (
        <section className="mt-8 max-w-4xl" data-testid="search-none" aria-labelledby="none-title">
          {found.maybe && (
            <div className="mb-8 rounded-lg border border-line p-5 sm:p-6" data-testid="search-maybe">
              <p className="text-sm font-semibold uppercase tracking-wider text-link">This may help</p>
              <p className="mt-1 font-heading text-2xl">{found.maybe.title}</p>
              {found.maybe.what && <p className="mt-1 text-lg">{found.maybe.what}</p>}
              <Link href={found.maybe.href} className={`${secondaryAction} mt-4`}>
                Open it
              </Link>
              <p className="mt-3 text-sm text-muted">It matches part of your question, not all of it, so PhyCode does not call it the answer.</p>
            </div>
          )}
          <h2 id="none-title" className="text-3xl">
            PhyCode has no checked answer for “{text}” yet.
          </h2>
          <p className="mt-2 text-lg">
            It answers only questions that the team has written up with sources, so it does not guess.
            {found.unknown.length > 0 && ` Words it does not know yet: ${found.unknown.slice(0, 6).join(", ")}.`}
          </p>
          {others.length === 0 && (
            <>
              <p className="mt-5 text-lg">Questions it can already answer:</p>
              <ul className="mt-2">
                {INVESTIGATIONS.map((i) => (
                  <li key={i.id}>
                    <Link href={`/why/${i.id}`} className={TEXT_LINK}>
                      {i.question}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {others.length > 0 && (
        <section className="mt-10 max-w-4xl" aria-labelledby="near-title">
          <h2 id="near-title" className="text-2xl">
            {found?.sure ? "Also related" : "The nearest things PhyCode has"}
          </h2>
          <ul className="mt-2" data-testid="search-near">
            {others.map((p) => (
              <li key={p.href} className="border-t border-line">
                <PlainLink href={p.href}>
                  <span className="block font-heading text-2xl group-hover:text-link">{p.title}</span>
                  <span className="block text-muted">{p.what}</span>
                </PlainLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hits.length > 0 && (
        <section className="mt-10 max-w-4xl" aria-labelledby="pages-title">
          <h2 id="pages-title" className="text-2xl">
            Pages with these words
          </h2>
          <ul className="mt-2" data-testid="hits">
            {hits.map((hit, i) => (
              <li key={`${hit.kind}${hit.title}${i}`} className="border-t border-line">
                <PlainLink href={hit.href}>
                  <span className="text-sm text-link">{hit.kind}</span>
                  <span className="block font-heading text-2xl group-hover:text-link">{hit.title}</span>
                  <span className="block text-muted">{hit.text}</span>
                </PlainLink>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!text && (
        <section className="mt-8">
          <h2 className="text-3xl">Questions PhyCode can answer</h2>
          <ul className="mt-3">
            {INVESTIGATIONS.map((i) => (
              <li key={i.id}>
                <Link href={`/why/${i.id}`} className={TEXT_LINK}>
                  {i.question}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </LearnFrame>
  );
}

/** The lab is a separate document, so it needs a plain link. */
const PlainLink: React.FC<{ href: string; children: React.ReactNode; inline?: boolean }> = ({ href, children, inline }) => {
  const look = inline ? TEXT_LINK : "group block py-4";
  return href.endsWith(".html") ? (
    <a href={href} className={look}>
      {children}
    </a>
  ) : (
    <Link href={href} className={look}>
      {children}
    </Link>
  );
};
