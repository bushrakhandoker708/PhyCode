import Head from "next/head";
import Link from "next/link";
import Hero from "@/components/Brand/Hero";
import OrbitStage from "@/components/Brand/OrbitStage";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar/Navbar";

/** The sunflower and Saturn: two rules of nature to change by hand. They stood on the home page before. */
export default function NaturePage() {
  return (
    <div className="min-h-screen">
      <Head>
        <title>The mathematics of nature - PhyCode</title>
      </Head>
      <Navbar />
      <main>
        <Hero second />
        <section className="overflow-x-clip">
          <div className="grid items-center gap-10 px-5 pb-16 pt-6 sm:px-10 xl:px-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-20 lg:pb-28">
            <OrbitStage />
            <div>
              <h2 className="text-5xl leading-none lg:text-6xl">One rule places a thousand seeds. Another moves a planet.</h2>
              <p className="mt-6 max-w-prose text-lg leading-relaxed">Move the speed. Then write the force law yourself in the Gravity Lab.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="/gravity.html" className={secondaryAction}>Open the Gravity Lab</a>
                <Link href="/experiment" className={secondaryAction}>All experiments</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
