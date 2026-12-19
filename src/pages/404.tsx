import Head from "next/head";
import Link from "next/link";
import FallenPetals from "@/components/Feedback/FallenPetals";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Navbar from "@/components/Navbar/Navbar";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col text-ink">
      <Head>
        <title>Page not found - PhyCode</title>
      </Head>
      <Navbar />
      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2">
        <div>
          <h1 className="text-5xl font-medium leading-[1.05] text-heading sm:text-6xl">We could not find that page</h1>
          <p className="mt-5 max-w-md text-lg text-muted">Its petals have fallen. The link may be old, or the lesson or problem may have moved.</p>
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
        </div>
        <FallenPetals code="404" />
      </main>
    </div>
  );
}
