import type { Key } from "./registry.ts";
import { t, type T } from "./words.ts";

/** Short checked answers to questions that a general explanation of the subject does not answer. The order matters: the first match is used. */
export const WHYS: { id: string; words: RegExp; about: Key; say: T[] }[] = [
  {
    id: "square-r",
    words: /\b(why|need|have)\b.{0,30}\b(square|squared|squaring)\b.{0,12}\b(r|distance|radius)\b|\b(why|need)\b.{0,30}\b(r|distance|radius) ?(is |be )?(squared?|\^ ?2|\*\* ?2|²)|\b(r|distance|radius) (squared?|\^ ?2)\b.{0,20}\bwhy\b|(r|দূরত্ব\S*|দূরত্বের).{0,12}(square|স্কয়ার|বর্গ).{0,20}কেন|কেন.{0,20}(r|দূরত্ব\S*).{0,12}(square|স্কয়ার|বর্গ)/i,
    about: "concept:gravitation",
    say: [
      t("The pull spreads out over a sphere, and the surface of a sphere is 4πr². Twice as far away it covers four times the surface, so only a quarter of the pull is left at each place.", "টানটা একটা গোলকের ওপর ছড়িয়ে যায়, আর গোলকের পৃষ্ঠ 4πr²। দ্বিগুণ দূরে পৃষ্ঠ চার গুণ, তাই প্রতি জায়গায় টান থাকে চার ভাগের এক ভাগ।"),
      t("Measurements say the same: planets move as 1/r² predicts. In Python write r**2, with brackets around it when you divide.", "মাপজোকও তাই বলে: গ্রহগুলো 1/r² মেনেই চলে। পাইথনে লেখো r**2, আর ভাগ করার সময় চারপাশে বন্ধনী দাও।"),
    ],
  },
  {
    id: "lower-high",
    words: /\b(why|when)\b.{0,50}\b(lower|move|reduce|decrease|change|set|make)\b.{0,20}\bhigh\b|\bhigh\b.{0,30}\b(lower|reduce|decrease|mid)\b.{0,20}\bwhy\b|\bwhy\b.{0,20}\bhigh ?= ?mid\b|high.{0,20}(কমাব|কমাই|কমে|নামাব).{0,12}(কেন|কখন)|কেন.{0,20}high.{0,20}(কমা|নামা)/i,
    about: "term:binary search",
    say: [
      t("Because the middle value worked. Everything above it works too, so the smallest value that works is at mid or below it. That is why high becomes mid.", "কারণ মাঝের মানটা কাজ করেছে। তার ওপরের সবগুলোও কাজ করে, তাই সবচেয়ে ছোট যে মান কাজ করে সেটা mid এ বা তার নিচে। তাই high হয়ে যায় mid।"),
      t("When the middle value fails, everything below it fails too. Then low moves up instead.", "মাঝের মান কাজ না করলে তার নিচের সবগুলোও করে না। তখন উল্টো low ওপরে ওঠে।"),
    ],
  },
  {
    id: "always-same",
    words: /\b(function|code|program|it)\b.{0,20}\b(always|only|every ?time)\b.{0,12}\b(returns?|gives?|prints?|shows?)\b.{0,16}\b(\d+(\.\d+)?|the same|one (number|value|answer))|\b(returns?|gives?|prints?)\b.{0,10}\balways\b.{0,12}(\d|the same)|(ফাংশন|কোড).{0,30}(সব সময়|সবসময়|প্রতিবার).{0,20}(একই|\d|১|০)/i,
    about: "concept:functions",
    say: [
      t("The function reaches the same return line every time, with a value that doesn't depend on its inputs.", "প্রতিবার ফাংশনটা একই return লাইনে পৌঁছায়, আর সেখানকার মান ইনপুটের ওপর নির্ভর করে না।"),
      t("Check three things. Is there a fixed number after return? Is return inside the loop, so it stops in the first round? Is the condition before it always true?", "তিনটা জিনিস দেখো। return এর পরে কি একটা স্থির সংখ্যা? return কি লুপের ভেতরে, তাই প্রথম পাকেই থামে? তার আগের শর্তটা কি সব সময় সত্য?"),
    ],
  },
];
export const whyIn = (text: string) => WHYS.find(({ words }) => words.test(text));
