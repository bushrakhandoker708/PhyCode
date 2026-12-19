import type { GetServerSideProps } from "next";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";
import ArticleView from "@/components/dsaArticle/Article";
import StatusPanel, { secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";
import { withDeadline } from "@/lib/deadline";
import { loadArticle, LOCAL_LESSONS, type ArticleResult } from "@/lib/topics";

type Props = { result: ArticleResult } | { result: null; reason: "not-configured" | "unavailable" };

export default function ArticlePage(props: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (props.result) return <ArticleView key={props.result.article.slug} {...props.result} />;

  const retry = async () => {
    setBusy(true);
    await router.replace(router.asPath);
    setBusy(false);
  };
  return (
    <div className="min-h-screen bg-charcoalBlack text-softSilver">
      <Head>
        <title>Article unavailable - PhyCode</title>
      </Head>
      <Navbar />
      <main className="px-4 py-16">
        <StatusPanel tone="error" title="Unable to load this article" onRetry={busy ? undefined : retry} testId="article-failure">
          <p>
            {busy
              ? "Trying again…"
              : props.reason === "not-configured"
              ? "This copy of PhyCode has no working database settings."
              : "The server did not answer in time, or refused the request. Please retry."}
          </p>
        </StatusPanel>
        <p className="mx-auto mt-4 max-w-xl">
          <Link href="/dsa" className={secondaryAction}>
            Back to the roadmap
          </Link>
        </p>
      </main>
    </div>
  );
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ params, res }) => {
  const slug = ([] as string[]).concat(params?.slug ?? []).join("/");
  const local = LOCAL_LESSONS[slug];
  try {
    const result = await withDeadline(loadArticle(slug), 9000);
    if (local && !result?.article.hasContent) return { redirect: { destination: local, permanent: false } };
    return result ? { props: { result: JSON.parse(JSON.stringify(result)) } } : { notFound: true };
  } catch (error) {
    if (local) return { redirect: { destination: local, permanent: false } };
    const code = String((error as { code?: unknown })?.code ?? "unknown");
    console.error(`Article load failed: ${code}`);
    res.statusCode = 503;
    return { props: { result: null, reason: code === "not-configured" ? "not-configured" : "unavailable" } };
  }
};
