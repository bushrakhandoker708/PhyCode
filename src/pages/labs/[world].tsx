import type { GetStaticPaths, GetStaticProps } from "next";
import Head from "next/head";
import React, { useState } from "react";
import Lab from "@/components/Labs/Lab";
import Navbar from "@/components/Navbar/Navbar";
import { TASKS } from "@/labs/tasks";
import { equationById } from "@/learn/equations";
import { useLearn } from "@/learn/store";

/** Workshop page for one 3D world, until it is joined to its experiment page. */
export default function LabPage({ id }: { id: string }) {
  const equation = equationById(id)!;
  const { owner } = useLearn();
  const [values, setValues] = useState(TASKS[id].start);
  return (
    <div className="learn min-h-screen">
      <Head>
        <title>{`${equation.title} - PhyCode`}</title>
        <meta name="robots" content="noindex" />
      </Head>
      <Navbar />
      <main>
        <Lab equation={equation} values={values} onChange={setValues} owner={owner} />
      </main>
    </div>
  );
}
export const getStaticPaths: GetStaticPaths = () => ({ paths: Object.keys(TASKS).map((world) => ({ params: { world } })), fallback: false });
export const getStaticProps: GetStaticProps = ({ params }) => ({ props: { id: params!.world }, });
