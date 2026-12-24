import React, { useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";
import Hero from "@/components/Brand/Hero";
import EscapeHero from "@/components/Flight/EscapeHero";
import { useHunt } from "@/components/Flight/useHunt";
import IntentPicker from "@/components/Learn/IntentPicker";
import OrbitStage from "@/components/Brand/OrbitStage";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";
import NextStep from "@/components/Problems/NextStep";

const LAB = "/gravity.html";
/** What a visitor sees first: the Earth mission, or the page from before with "sunflower". */
const OPENING: "earth" | "sunflower" = "earth";
const EARTH = (OPENING as string) === "earth";

const Mission: React.FC = () => {
  const { hunt, shoot, again } = useHunt();
  return <EscapeHero guest name="" hunt={hunt} shoot={shoot} again={again} />;
};

/** The welcome page for guests. */
const Welcome: React.FC = () => {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key?.toLowerCase() !== "l" || event.metaKey || event.ctrlKey || event.altKey) return;
      event.preventDefault(); // Otherwise the letter lands in the email field.
      router.push("/login");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <div className="min-h-screen">
      <Head>
        <title>{EARTH ? "PhyCode - Can your code escape Earth?" : "PhyCode - Code the universe"}</title>
      </Head>
      <Navbar overArt={!EARTH} />
      <main>
        {EARTH ? <Mission /> : <><NextStep /><Hero /></>}

        <section id="start" className="scroll-mt-4 px-5 pt-12 sm:px-10 xl:px-14" aria-labelledby="start-title">
          <h2 id="start-title" className="text-3xl leading-none">What brings you here?</h2>
          <IntentPicker inline className="mt-3" />
        </section>

        {EARTH && <div className="pt-12"><Hero second /></div>}
        <section className="overflow-x-clip">
          <div className="grid items-center gap-10 px-5 pb-16 pt-6 sm:px-10 xl:px-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20 lg:pb-28">
            <OrbitStage />
            <div>
              <h2 className="text-5xl leading-none lg:text-6xl">One rule places a thousand seeds. Another moves a planet.</h2>
              <p className="mt-6 max-w-prose text-lg leading-relaxed">Move the speed. Then write the force law yourself in the Gravity Lab.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={LAB} className={secondaryAction}>
                  Open the Gravity Lab
                </a>
                <Link href="/dsa" className={secondaryAction}>
                  Open the coding roadmap
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Welcome;
