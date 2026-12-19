import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import Logo from "@/components/Brand/Logo";
import OrbitStage from "@/components/Brand/OrbitStage";
import ProgressHead from "@/components/Brand/ProgressHead";
import StatusPanel, { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";
import ProblemsTable from "@/components/ProblemsTable/ProblemsTable";
import { useLibrary } from "@/hooks/useLibrary";
import { useRequireUser } from "@/hooks/useRequireUser";

export default function Home() {
  const { user, loading, leave } = useRequireUser("/auth");
  const [stuck, setStuck] = useState(false);
  const { library, student, studentFailed } = useLibrary(user?.uid);

  useEffect(() => {
    if (user) return;
    const timer = setTimeout(() => setStuck(true), 10000);
    return () => clearTimeout(timer);
  }, [user]);

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        {stuck ? (
          <StatusPanel title="This is taking longer than usual" home={false} onRetry={leave}>
            <p>Retry opens the welcome page.</p>
          </StatusPanel>
        ) : (
          <div role="status" className="text-center">
            <Logo />
            <p className="mt-3 text-muted">{loading ? "Checking your session…" : "Opening the welcome page…"}</p>
          </div>
        )}
      </main>
    );
  }

  const problems = library.data;
  const solved = student?.solved ?? [];
  const done = problems.filter((problem) => solved.includes(problem.id)).length;
  const next = student && problems.find((problem) => !solved.includes(problem.id) && !problem.link);
  const name = (student?.displayName || user.displayName || "").split(" ")[0];

  return (
    <div className="min-h-screen">
      <Head>
        <title>Home - PhyCode</title>
      </Head>
      <Navbar />
      <main>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <VerifyEmailNotice />
        </div>

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:py-16">
          <div className="flex flex-col justify-center">
            <h1 className="break-words text-6xl leading-[0.95] sm:text-7xl">
              {name ? (
                <>
                  Welcome back, <em>{name}</em>
                </>
              ) : (
                "Welcome back"
              )}
            </h1>
            <p className="mt-4 font-heading text-2xl italic text-muted">Quality over quantity.</p>

            {studentFailed ? (
              <p role="status" className="mt-8 text-danger">
                We could not load your progress. Refresh to see it.
              </p>
            ) : (
              student &&
              problems.length > 0 && (
                <div className="mt-8 flex items-center gap-6" data-testid="progress">
                  <ProgressHead total={problems.length} done={done} className="h-28 w-28 shrink-0 sm:h-36 sm:w-36" />
                  <p>
                    <span className="block font-mono text-2xl font-semibold text-accent">
                      {done} of {problems.length}
                    </span>
                    problems solved
                    <span className="mt-1 block text-sm text-muted">Each seed is a problem. Solved ones turn gold.</span>
                  </p>
                </div>
              )
            )}

            <div className="mt-8 flex flex-wrap gap-3">
              {next && (
                <Link className={primaryAction} href={`/problems/${encodeURIComponent(next.id)}`}>
                  {done ? "Continue" : "Start"}: {next.title}
                </Link>
              )}
              <Link className={secondaryAction} href="/dsa">
                DSA roadmap
              </Link>
            </div>
          </div>

          <div className="border-line max-lg:border-t max-lg:pt-10 lg:border-l lg:pl-12">
            <h2 className="text-4xl">Gravity Lab</h2>
            <p className="mt-2 text-muted">Change the law in code, then watch what the orbit does.</p>
            <OrbitStage className="mt-4" />
            <a href="/gravity.html" className={`${primaryAction} mt-6`}>
              Open the lab
            </a>
          </div>
        </section>

        <section className="page border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <h2 className="mb-6 text-5xl">Problems</h2>
            <ProblemsTable library={library} solved={solved} starred={student?.starred ?? []} />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
