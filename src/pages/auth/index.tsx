import React, { useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";
import SeedLab from "@/components/Brand/SeedLab";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

const AREAS = [
  { title: "Simulate. Visualize. Optimize.", text: "In the Gravity Lab you write the force law, launch a probe and compare its path with real physics. No account needed.", href: "/gravity.html", link: "Open the Gravity Lab" },
  { title: "From your first loop to dynamic programming.", text: "The roadmap orders data structures and algorithms into topics you can follow step by step.", href: "/dsa", link: "Open the roadmap" },
  { title: "Solve physics in C++.", text: "Read a problem, write a program and check it against test cases. Your solved problems are kept in your account.", href: "/register", link: "Create an account" },
];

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
        <title>PhyCode - Code the universe</title>
      </Head>
      <Navbar />
      <main>
        <section className="border-b border-line">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:min-h-[calc(100vh-69px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:py-10">
            <div>
              <h1 className="text-6xl font-medium leading-[0.98] text-heading sm:text-7xl xl:text-8xl">
                Code the <span className="italic text-link">universe</span>
              </h1>
              <p className="mt-6 max-w-lg text-xl leading-relaxed text-muted">Learn by building. From Newton to algorithms, in one playground.</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <Link href="/login" className={primaryAction}>
                  Start practising
                </Link>
                <Link href="/dsa" className={secondaryAction}>
                  Learn to Code
                </Link>
                <a href="/gravity.html" className={secondaryAction}>
                  Gravity Lab
                </a>
              </div>
              <p className="mt-6 hidden text-sm text-muted lg:block">
                Press <kbd className="rounded border border-line px-2 py-0.5 font-mono text-ink">L</kbd> to log in
              </p>
            </div>
            <SeedLab />
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-20">
          {AREAS.map(({ title, text, href, link }) => (
            <section key={href} className="grid gap-4 border-t border-line py-10 first:border-0 md:grid-cols-2 md:gap-12">
              <h2 className="text-3xl font-medium leading-tight text-heading sm:text-4xl">{title}</h2>
              <div>
                <p className="max-w-prose text-lg leading-relaxed">{text}</p>
                {/* A plain link: the lab is a separate document, not an app route. */}
                <a href={href} className="mt-3 inline-flex min-h-[44px] items-center font-semibold text-link underline underline-offset-4 hover:text-heading">
                  {link}
                </a>
              </div>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Welcome;
