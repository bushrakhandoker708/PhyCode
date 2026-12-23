import Head from "next/head";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import Avatar from "@/components/Brand/Avatar";
import FittedName from "@/components/Brand/FittedName";
import ProgressHead from "@/components/Brand/ProgressHead";
import Logout from "@/components/Buttons/Logout";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import { Field, FormNotice, nameProblem, type Notice } from "@/components/Modals/fields";
import Navbar from "@/components/Navbar/Navbar";
import AboutForm from "@/components/Profile/AboutForm";
import { changeDisplayName, requestPasswordReset } from "@/firebase/authActions";
import { useBusy } from "@/hooks/useBusy";
import { useLibrary } from "@/hooks/useLibrary";
import { useRequireUser } from "@/hooks/useRequireUser";
import { describeAuthError } from "@/lib/authErrors";
import type { DBProblem } from "@/utils/types/problem";

const ROW = "grid gap-6 border-t border-line py-12 scroll-mt-24 md:grid-cols-[14rem_minmax(0,1fr)]";

const ProblemLinks: React.FC<{ ids: string[]; problems: DBProblem[]; empty: string }> = ({ ids, problems, empty }) =>
  ids.length === 0 ? (
    <p className="text-muted">{empty}</p>
  ) : (
    <ul>
      {ids.map((id) => (
        <li key={id}>
          <Link href={`/problems/${encodeURIComponent(id)}`} className="inline-flex min-h-[40px] items-center break-words font-medium text-link underline-offset-4 hover:underline">
            {problems.find((problem) => problem.id === id)?.title ?? id}
          </Link>
        </li>
      ))}
    </ul>
  );

export default function Profile() {
  const { user } = useRequireUser("/login?next=%2Fprofile");
  const { refresh } = useAuth();
  const { library, student, studentFailed } = useLibrary(user?.uid);
  const [typed, setTyped] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<Notice | null>(null);
  const [resetNotice, setResetNotice] = useState<Notice | null>(null);
  const saving = useBusy();
  const sending = useBusy();
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    setTyped(null);
    setSaved(null);
  }, [user?.uid]);

  if (!user)
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <p role="status" className="text-muted">Checking your session…</p>
      </main>
    );

  const current = saved ?? (student?.displayName || user.displayName || "");
  const name = typed ?? current;
  const joined = student?.createdAt ?? (user.metadata.creationTime ? new Date(user.metadata.creationTime) : null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = nameProblem(name);
    setError(found);
    setNotice(null);
    if (found) return document.getElementById("displayName")?.focus();
    if (!saving.start()) return;
    try {
      await changeDisplayName(user, name);
      setSaved(name.trim());
      setTyped(null);
      setNotice({ kind: "success", text: "Your name is saved." });
      await refresh().catch(() => undefined); // The name is stored. Only the menu would be late.
    } catch {
      setNotice({ kind: "recoverable", text: "We could not save your name. Please try again." });
    } finally {
      saving.stop();
    }
  };

  const sendReset = async () => {
    if (!user.email || !sending.start()) return;
    setResetNotice(null);
    try {
      await requestPasswordReset(user.email);
      setResetNotice({ kind: "success", text: "We sent a link to your email. Open it to choose a new password." });
    } catch (failure) {
      const { message, kind } = describeAuthError(failure);
      setResetNotice({ kind, text: message });
    } finally {
      sending.stop();
    }
  };

  return (
    <div className="min-h-screen">
      <Head>
        <title>Profile - PhyCode</title>
      </Head>
      <Navbar />
      <main className="px-5 pb-16 sm:px-10 xl:grid xl:grid-cols-2 xl:gap-x-16 xl:px-14">
        <div className="xl:col-span-2">
          <VerifyEmailNotice />
        </div>
        <header className="flex flex-wrap items-center gap-x-9 gap-y-6 py-14 xl:col-span-2">
          <Avatar name={current || user.email || ""} className="h-24 w-24 text-4xl" />
          <div className="min-w-[min(100%,16rem)] flex-1 [container-type:inline-size]">
            <h1 className="text-5xl leading-none sm:text-7xl">{current ? <FittedName name={current} /> : "Your profile"}</h1>
            {joined && (
              <p className="mt-3 text-muted">
                Learning here since {joined.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
              </p>
            )}
          </div>
        </header>

        <section id="details" className={ROW} aria-labelledby="details-title">
          <h2 id="details-title" className="text-3xl leading-tight">Your details</h2>
          <form onSubmit={save} noValidate className="max-w-md space-y-5">
            <Field label="Display name" id="displayName" type="text" autoComplete="nickname" value={name} onChange={(e) => setTyped(e.target.value)} error={error} hint="2 to 50 characters." />
            <div>
              <p className="text-sm font-medium">Email</p>
              <p className="mt-1 break-words">{user.email}</p>
              <p className={`mt-1 text-sm ${user.emailVerified ? "text-success" : "text-amber"}`}>{user.emailVerified ? "Verified" : "Not verified yet"}</p>
            </div>
            <FormNotice notice={notice} />
            <button type="submit" disabled={saving.busy || name.trim() === current} className={`${primaryAction} disabled:cursor-not-allowed disabled:opacity-60`}>
              {saving.busy ? "Saving…" : "Save changes"}
            </button>
          </form>
        </section>

        <section className={ROW} aria-labelledby="about">
          <h2 id="about" className="text-3xl leading-tight">About you</h2>
          {student ? (
            <AboutForm key={user.uid} user={user} bio={student.bio} interests={student.interests} />
          ) : (
            <p role="status" className="text-muted">{studentFailed ? "We could not load your notes. Refresh to see them." : "Loading your notes…"}</p>
          )}
        </section>

        <section id="progress" className={ROW} aria-labelledby="progress-title">
          <h2 id="progress-title" className="text-3xl leading-tight">Your progress</h2>
          {studentFailed ? (
            <p role="status" className="text-danger">We could not load your progress. Refresh to see it.</p>
          ) : !student ? (
            <p role="status" className="text-muted">Loading your progress…</p>
          ) : (
            <div className="grid gap-8 sm:grid-cols-2">
              {library.data.length > 0 && (
                <div className="flex items-center gap-5 sm:col-span-2">
                  <ProgressHead total={library.data.length} done={library.data.filter(({ id }) => student.solved.includes(id)).length} className="h-32 w-32 shrink-0" />
                  <p className="max-w-xs text-muted">Each seed is one problem in the library. It turns gold when all its cases pass.</p>
                </div>
              )}
              <div data-testid="solved-list">
                <h3 className="mb-2 text-2xl">
                  Solved <span className="font-mono text-accent">{student.solved.length}</span>
                </h3>
                <ProblemLinks ids={student.solved} problems={library.data} empty="Nothing yet. A problem appears here when all its cases pass." />
              </div>
              <div data-testid="starred-list">
                <h3 className="mb-2 text-2xl">
                  Starred <span className="font-mono text-accent">{student.starred.length}</span>
                </h3>
                <ProblemLinks ids={student.starred} problems={library.data} empty="Use the star on a problem to keep it here." />
              </div>
              <p className="text-muted sm:col-span-2">
                Gravity Lab experiments stay in this browser, not in your account. Find them in the{" "}
                <a href="/gravity.html#review" className="font-medium text-link underline underline-offset-4">
                  lab book
                </a>
                .
              </p>
            </div>
          )}
        </section>

        <section id="security" className={ROW} aria-labelledby="security-title">
          <h2 id="security-title" className="text-3xl leading-tight">Password and session</h2>
          <div className="max-w-md space-y-5">
            <p className="text-muted">To change your password, we send a link to your email.</p>
            <FormNotice notice={resetNotice} />
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={sendReset} disabled={sending.busy || resetNotice?.kind === "success"} className={`${secondaryAction} disabled:cursor-not-allowed disabled:opacity-60`}>
                {sending.busy ? "Sending…" : "Send password link"}
              </button>
              <Logout className={secondaryAction} />
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
