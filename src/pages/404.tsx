import Head from "next/head";
import Link from "next/link";
import LostOrbit from "@/components/Feedback/LostOrbit";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <Head>
        <title>Page not found - PhyCode</title>
      </Head>
      <Navbar />
      <main className="mx-auto grid w-full max-w-[1440px] flex-1 items-center gap-6 px-5 py-12 sm:px-8 lg:px-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <p className="font-mono text-sm text-muted">Error 404</p>
          <h1 className="mt-3 text-6xl leading-[0.95] sm:text-7xl xl:text-8xl">
            Lost in <em>orbit.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed">The page you were looking for has moved beyond our observable universe. The link may be old, or the lesson may have a new address.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className={primaryAction}>
              Return home
            </Link>
            <a href="/gravity.html" className={secondaryAction}>
              Explore the laboratory
            </a>
            <Link href="/dsa" className={secondaryAction}>
              DSA roadmap
            </Link>
          </div>
        </div>
        <LostOrbit />
      </main>
    </div>
  );
}
