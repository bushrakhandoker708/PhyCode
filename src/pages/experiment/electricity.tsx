import Head from "next/head";
import React, { useEffect } from "react";
import Footer from "@/components/Footer";
import ElectricLab from "@/components/Labs/ElectricLab";
import Navbar from "@/components/Navbar/Navbar";
import { useLearn } from "@/learn/store";

/** A workbench with a battery, lamps and a meter: V = I R from own readings. */
export default function ElectricityPage() {
  const { visit } = useLearn();
  useEffect(() => void visit({ href: "/experiment/electricity", title: "What makes a lamp bright?", detail: "Laboratory" }), [visit]);
  return (
    <div className="learn min-h-screen">
      <Head>
        <title>Electricity: voltage, current, resistance - PhyCode</title>
      </Head>
      <Navbar />
      <main>
        <ElectricLab />
      </main>
      <Footer />
    </div>
  );
}
