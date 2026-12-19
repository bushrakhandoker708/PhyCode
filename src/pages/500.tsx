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
      <main className="mx-auto grid min-h-screen max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div role="alert">
          <h1 className="text-5xl font-medium leading-[1.05] text-heading sm:text-6xl">PhyCode could not load this page</h1>
          <p className="mt-5 max-w-md text-lg text-muted">The problem is on our side. Try again in a moment.</p>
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
