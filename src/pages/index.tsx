import { useEffect, useState } from "react";
import Head from "next/head";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import Observatory from "@/components/Brand/Observatory";
import Logo from "@/components/Brand/Logo";
import StatusPanel from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";
import { useLibrary } from "@/hooks/useLibrary";
import { useRequireUser } from "@/hooks/useRequireUser";

export default function Home() {
  const { user, loading, leave } = useRequireUser("/auth");
  const [stuck, setStuck] = useState(false);
  const { student } = useLibrary(user?.uid);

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

  return (
    <div className="min-h-screen">
      <Head>
        <title>Home - PhyCode</title>
      </Head>
      <Navbar />
      <main className="overflow-x-clip">
        <div className="px-5 sm:px-10 xl:px-14">
          <VerifyEmailNotice />
          <Observatory name={(student?.displayName || user.displayName || "").trim()} />
        </div>
      </main>
      <Footer />
    </div>
  );
}
