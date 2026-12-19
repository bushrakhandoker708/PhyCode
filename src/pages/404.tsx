import Head from "next/head";
import Link from "next/link";
import Navbar from "@/components/Navbar/Navbar";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-charcoalBlack text-softSilver">
      <Head>
        <title>Page not found - PhyCode</title>
      </Head>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
        <p className="font-semibold text-goldenAmber">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">We could not find that page</h1>
        <p className="mt-4 text-muted">The link may be old, or the lesson or problem may have moved.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={primaryAction}>
            Home
          </Link>
          <Link href="/dsa" className={secondaryAction}>
            DSA roadmap
          </Link>
          <a href="/gravity.html" className={secondaryAction}>
            Gravity Lab
          </a>
        </div>
      </main>
    </div>
  );
}
