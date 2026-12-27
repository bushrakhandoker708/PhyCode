import { onlyEnglish, t, type T } from "../phi/words.ts";

/**
 * One moment for Phi in every film that plays on the films page. The second belongs to a scene of the finished film (scenes.json), and
 * tests/moments.mjs fails for a film without a moment, a second outside its scene, or a question that Phi cannot answer.
 */
export interface Moment {
  /** The scene that it belongs to, and the second in the finished film from which it is offered. */
  scene: string;
  at: number;
  /** What Phi says about the picture. It stands below the film and is never spoken by itself. */
  say: T;
  /** The question that the button asks, answered from Phi's checked texts. */
  ask: T;
  /** Where the learner tries the same thing. */
  go: { name: T; href: string };
}
export const MOMENTS: Record<string, Moment> = {
  "missing-14-metres": {
    scene: "triangle",
    at: 56,
    say: t("This triangle is the road that the brakes need. At double the speed, how many times as large is it?", "এই ত্রিভুজটাই ব্রেকের দরকারি রাস্তা। বেগ দ্বিগুণ হলে এটা কত গুণ বড় হবে?"),
    ask: t("Why does a car need more road at double speed?", "দ্বিগুণ বেগে থামার দূরত্ব চার গুণ কেন?"),
    go: { name: t("Try it with the car", "গাড়ি দিয়ে চেষ্টা করো"), href: "/investigate/stop-the-car" },
  },
  "one-launch-512-answers": {
    scene: "ruled-out",
    at: 33.5,
    say: t("One launch, and 512 speeds are gone. Which speed would you test next?", "একটা উৎক্ষেপণেই ৫১২টা বেগ বাদ। এরপর কোন বেগটা পরীক্ষা করবে?"),
    ask: t("What is binary search?", "বাইনারি সার্চ কী?"),
    go: { name: t("Launch the rocket yourself", "নিজে রকেট ছাড়ো"), href: "/investigate/escape-earth" },
  },
  "the-lighter-car-wins": {
    scene: "square",
    at: 40,
    say: onlyEnglish("Twice the speed, and the square holds four copies. How much more energy does the faster car carry?"),
    ask: t("Which formula gives the kinetic energy?", "কোন সূত্রে গতিশক্তি পাওয়া যায়?"),
    go: { name: onlyEnglish("Try it in the laboratory"), href: "/experiment/kinetic-energy" },
  },
};
