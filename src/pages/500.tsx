import Head from "next/head";
import Link from "next/link";
import FallenPetals from "@/components/Feedback/FallenPetals";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

// No menu here: it needs parts of the app that may be the ones that failed.
export default function ServerError() {
  return (
    <div className="min-h-screen text-ink">
      <Head>
        <title>Something went wrong - PhyCode</title>
      </Head>
      <main className="mx-auto grid min-h-screen max-w-[1440px] items-center gap-8 px-5 py-12 sm:px-8 lg:px-12 lg:grid-cols-2">
        <div role="alert">
          <p className="font-mono text-sm text-muted">Error 500</p>
          <h1 className="mt-3 text-5xl leading-none sm:text-7xl">PhyCode could not load this page.</h1>
          <p className="mt-5 max-w-md text-lg">The problem is on our side. Try again in a moment.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => window.location.reload()} className={primaryAction}>
              Retry
            </button>

            <Link href="/auth" className={secondaryAction}>
              Back to Home
            </Link>
          </div>
        </div>
        <FallenPetals code="500" />
      </main>
    </div>
  );
}
