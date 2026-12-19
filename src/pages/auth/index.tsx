import React, { useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";
import Hero from "@/components/Brand/Hero";
import OrbitStage from "@/components/Brand/OrbitStage";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

const CHAPTERS = [
  { title: "Solve physics in C++.", text: "Read a problem, write a program and check it against test cases. Your solved problems are kept in your account.", href: "/register", link: "Create an account" },
  { title: "From your first loop to dynamic programming.", text: "The roadmap puts data structures and algorithms in an order you can follow, topic by topic.", href: "/dsa", link: "Open the roadmap" },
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
        <title>PhyCode - Write the code. See the physics. Question the AI.</title>
      </Head>
      <Navbar overArt />
      <main>
        <Hero />

        <section className="page overflow-x-clip border-t border-line">
          <div className="mx-auto grid max-w-[1500px] items-center gap-10 px-5 py-16 sm:px-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20 lg:py-28">
            <OrbitStage />
            <div>
              <h2 className="text-5xl leading-none lg:text-6xl">A right answer can hide a wrong law.</h2>
              <p className="mt-6 max-w-prose text-lg leading-relaxed">
                In the Gravity Lab you write the force law in Python and launch a probe. At one distance your orbit can look perfect. At another, the physics disagrees, and you find out why. No account needed.
              </p>
              <a href="/gravity.html" className={`${secondaryAction} mt-8`}>
                Open the Gravity Lab
              </a>
            </div>
          </div>
        </section>

        <div className="mx-auto grid max-w-[1500px] px-5 sm:px-10 lg:grid-cols-2">
          {CHAPTERS.map(({ title, text, href, link }) => (
            <section key={href} className="border-t border-line py-14 first:border-0 lg:border-0 lg:py-24 lg:first:border-r lg:first:pr-16 lg:last:pl-16">
              <h2 className="text-4xl leading-[1.05] lg:text-5xl">{title}</h2>
              <p className="mt-5 max-w-prose text-lg leading-relaxed text-ink">{text}</p>
              <Link href={href} className="mt-4 inline-flex min-h-[44px] items-center font-semibold text-ink underline decoration-action decoration-2 underline-offset-8 hover:text-link">
                {link}
              </Link>
            </section>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Welcome;
