import Head from "next/head";
import React, { useEffect } from "react";
import Footer from "@/components/Footer";
import RoverLab from "@/components/Labs/RoverLab";
import Navbar from "@/components/Navbar/Navbar";
import { useLearn } from "@/learn/store";

/** The rover of the submission film as an experiment: five searches on one Moon map. */
export default function RoverPage() {
  const { visit } = useLearn();
  useEffect(() => void visit({ href: "/experiment/rover", title: "Which way home?", detail: "Laboratory" }), [visit]);
  return (
    <div className="learn min-h-screen">
      <Head>
        <title>Moon rover: five searches - PhyCode</title>
      </Head>
      <Navbar />
      <main>
        <RoverLab />
      </main>
      <Footer />
    </div>
  );
}
