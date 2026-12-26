import { useEffect, useState } from "react";
import Head from "next/head";
import VerifyEmailNotice from "@/components/Auth/VerifyEmailNotice";
import Observatory from "@/components/Brand/Observatory";
import { useAuth } from "@/components/Auth/AuthProvider";
import Logo from "@/components/Brand/Logo";
import TalkToPhi from "@/components/Home/TalkToPhi";
import TodayCard from "@/components/Home/TodayCard";
import VisitorHome from "@/components/Home/VisitorHome";
import Welcome from "@/components/Home/Welcome";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";
import { useLibrary } from "@/hooks/useLibrary";

/** Set in a browser where somebody was signed in, so that their page does not begin with the one for visitors. */
const KNOWN = "phycode-signed-in";

/** Open to everybody. A visitor gets the whole home page at once, and somebody with an account gets their own. */
export default function Home() {
  return (
    <>
      <Welcome />
      <Page />
    </>
  );
}

function Page() {
  const { user, loading } = useAuth();
  const [waiting, setWaiting] = useState(false);
  const { student } = useLibrary(user?.uid);

  useEffect(() => {
    try {
      if (user) localStorage.setItem(KNOWN, "1");
      else if (!loading) localStorage.removeItem(KNOWN);
      setWaiting(loading && localStorage.getItem(KNOWN) === "1");
    } catch {}
  }, [user, loading]);

  if (!user && waiting) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div role="status" className="text-center">
          <Logo />
          <p className="mt-3 text-muted">Checking your session…</p>
        </div>
      </main>
    );
  }
  if (!user) return <VisitorHome />;

  return (
    <div className="min-h-screen">
      <Head>
        <title>Home - PhyCode</title>
      </Head>
      <Navbar />
      <main className="overflow-x-clip">
        <div className="px-5 sm:px-10 xl:px-14">
          <VerifyEmailNotice />
          <TodayCard className="py-6" />
        </div>
        <Observatory name={(student?.displayName || user.displayName || "").trim()} />
        <TalkToPhi className="px-5 py-16 sm:px-10 xl:px-14" />
      </main>
      <Footer />
    </div>
  );
}
