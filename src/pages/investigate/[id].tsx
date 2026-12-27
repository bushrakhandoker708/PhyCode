import type { GetStaticPaths, GetStaticProps } from "next";
import dynamic from "next/dynamic";
import React from "react";
import type { FilmFiles } from "@/investigate/film";

/** The investigations that are ready. An unfinished one has no page. */
const READY = { "escape-earth": dynamic(() => import("@/components/Investigate/EscapeEarth")), "stop-the-car": dynamic(() => import("@/components/Investigate/StopCar")), "car-and-truck": dynamic(() => import("@/components/Investigate/TwoCars")) };
type Id = keyof typeof READY;

export default function Investigation({ id, film }: { id: Id; film: FilmFiles | null }) {
  const View = READY[id] as React.ComponentType<{ film: FilmFiles | null }>;
  return <View key={id} film={film} />;
}
export const getStaticPaths: GetStaticPaths = () => ({ paths: Object.keys(READY).map((id) => ({ params: { id } })), fallback: false });
export const getStaticProps: GetStaticProps = async ({ params }) => {
  // The build draws the three pages at the same time, and Next waits for lazy parts only in the first of them. Without this one could be saved empty.
  await Promise.all([import("@/components/Investigate/EscapeEarth"), import("@/components/Investigate/StopCar"), import("@/components/Investigate/TwoCars")]);
  await new Promise((done) => setTimeout(done)); // The lazy parts take the same modules in their own turn, just after.
  const { filmFiles } = await import("@/investigate/filmFiles");
  return { props: { id: params!.id, film: params!.id === "stop-the-car" ? filmFiles("missing-14-metres") : null } };
};
