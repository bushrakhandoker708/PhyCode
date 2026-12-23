import React, { useEffect } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useAuth } from "@/components/Auth/AuthProvider";
import Hero from "@/components/Brand/Hero";
import IntentPicker from "@/components/Learn/IntentPicker";
import OrbitStage from "@/components/Brand/OrbitStage";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

const LAB = "/gravity.html";
const QUESTIONS = [
  { name: "Nature", title: "What pattern do you see?", text: "Two sets of spirals cross in the seeds. Count each set. You often find neighbours in 1, 1, 2, 3, 5, 8, 13, 21, 34. Not every flower obeys." },
  { name: "Mathematics", title: "What rule could produce it?", text: "One turn, repeated. Seed n sits at n times the angle, at a distance that grows with the square root of n." },
  { name: "Computation", title: "Can you recreate it with code?", text: "Read a problem, write C++ and check it against test cases. Start from your first loop if you need to.", href: "/register", link: "Create an account" },
  { name: "Verification", title: "How do you know your model is correct?", text: "A convincing answer can still be wrong. Test one that an AI might give you.", href: `${LAB}#blind`, link: "Challenge the AI" },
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
      <Navbar overArt />
      <main>
        <Hero />

        <section id="start" className="scroll-mt-4 px-5 pt-14 sm:px-10 xl:px-14 lg:pt-20" aria-labelledby="start-title">
          <h2 id="start-title" className="text-5xl leading-none lg:text-6xl">What are you trying to understand today?</h2>
          <p className="mt-4 max-w-prose text-lg">For students of physics and of programming. Everything here opens without an account.</p>
          <IntentPicker className="mt-8 md:grid-cols-2 xl:grid-cols-5" />
        </section>

        <div className="px-5 py-16 sm:px-10 xl:px-14 lg:py-24">
          <ol className="grid gap-x-10 sm:grid-cols-2 xl:grid-cols-4">
            {QUESTIONS.map(({ name, title, text, href, link }) => (
              <li key={name} className="flex flex-col border-t border-line py-8">
                <p className="font-medium text-link">{name}</p>
                <h2 className="mt-3 text-3xl leading-[1.05] xl:min-h-[3.15em] xl:text-4xl">{title}</h2>
                <p className="mt-4 max-w-prose leading-relaxed">{text}</p>
                {href && (
                  <a href={href} className="mt-3 inline-flex min-h-[44px] items-center self-start font-semibold underline decoration-action decoration-2 underline-offset-8 hover:text-link">
                    {link}
                  </a>
                )}
              </li>
            ))}
          </ol>
        </div>

        <section className="overflow-x-clip">
          <div className="grid items-center gap-10 px-5 pb-16 pt-6 sm:px-10 xl:px-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20 lg:pb-28">
            <OrbitStage />
            <div>
              <h2 className="text-5xl leading-none lg:text-6xl">One rule places a thousand seeds. Another moves a planet.</h2>
              <p className="mt-6 max-w-prose text-lg leading-relaxed">
                Growth and gravity are different things, but you study both the same way: write a model, run it, and test it. In the Gravity Lab you write the force law in Python. At one distance your orbit can look perfect. At another, the physics disagrees. No account needed.
              </p>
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
