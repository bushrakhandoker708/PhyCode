import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import Logo from "@/components/Brand/Logo";
import OrbitStage from "@/components/Brand/OrbitStage";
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

        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-16">
          <div className="flex flex-col justify-center">
            <h1 className="break-words text-5xl font-medium leading-[1.05] text-heading sm:text-6xl">
              {name ? (
                <>
                  Welcome back, <em>{name}</em>
                </>
              ) : (
                "Welcome back"
              )}
            </h1>
            <p className="mt-4 font-heading text-xl italic text-muted">Quality over quantity.</p>

            {studentFailed ? (
              <p role="status" className="mt-8 text-danger">
                We could not load your progress. Refresh to see it.
              </p>
            ) : (
              student &&
              problems.length > 0 && (
                <div className="mt-8 max-w-md" data-testid="progress">
                  <p>
                    <span className="font-mono text-2xl font-semibold text-accent">
                      {done} of {problems.length}
                    </span>{" "}
                    problems solved
                  </p>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-line" aria-hidden="true">
                    <div className="h-full bg-accent" style={{ width: `${(100 * done) / problems.length}%` }} />
                  </div>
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

          <div className="night plaster rounded-xl bg-paper p-6 text-ink sm:p-8">
            <h2 className="text-3xl font-medium">Gravity Lab</h2>
            <p className="mt-2 text-muted">Change the law in code, then watch what the orbit does.</p>
            <OrbitStage className="mt-4" />
            <a href="/gravity.html" className={`${primaryAction} mt-6`}>
              Open the lab
            </a>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <h2 className="mb-6 text-4xl font-medium text-heading">Problems</h2>
            <ProblemsTable library={library} solved={solved} starred={student?.starred ?? []} />
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
