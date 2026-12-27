import { fallTime } from "../learn/claims.ts";
import type { Reply } from "./brain.ts";
import { t, type T } from "./words.ts";

/**
 * "A heavier object always falls faster." Phi gives no yes or no. It offers the experiment, and fallTime() of the checked claims calculates both times.
 * Two balls of the same size (11 cm radius), 1 kg and 10 kg, dropped from 20 m, with the air of sea level or without air.
 */
export type FallStep = "offered" | "vacuum" | "air";
const LIGHT = 1, HEAVY = 10, HEIGHT = 20;
const CLAIM = /\b(?:heav(?:y|ier)|more mass|bigger mass)\b.{0,40}\b(?:falls?|drops?|lands?|hits? the ground)\b.{0,24}\b(?:fast(?:er)?|quick(?:er|ly)?|first|sooner|before)\b|ভারী.{0,40}(?:আগে|দ্রুত|তাড়াতাড়ি|জোরে).{0,16}(?:পড়|নাম)|(?<![a-z])(?:bhari|vari|heavy|beshi vor|beshi bhor)(?![a-z]).{0,40}(?:age|druto|taratari|tara tari|jore|fast).{0,16}(?:pore|porbe|name|nambe)/i;
const ASKS = /^\W*(?:why|how|is it|does|do|keno|কেন)\b/i;
const YES = /^\W*(?:yes|yeah|yep|sure|ok|okay|let'?s|try|test|show|go|do it|run|ha+|hya|hyan|thik ache|cholo|dekhao|হ্যাঁ|হ্যা|ঠিক আছে|চলো|দেখাও)(?![a-z\u0980-\u09ff])/i, NO_AIR = /\b(?:without|no) air\b|\bvacuum\b|বাতাস ছাড়া|batas chara/i, AIR = /\bair\b|বাতাস|(?<![a-z])batas/i;
const VACUUM = { label: t("Test it without air", "বাতাস ছাড়া পরীক্ষা করি"), ask: { text: "test it without air" } }, WITH = { label: t("Now with air", "এবার বাতাসসহ"), ask: { text: "now with air" } };
const s = (x: number) => x.toFixed(2);

/** Null when the message is about something else. Then the talk goes its usual way, and the offer is forgotten. */
export function fallReply(text: string, step: FallStep | undefined): { step: FallStep; reply: Reply } | null {
  const make = (next: FallStep, say: T[], more: Partial<Reply>): { step: FallStep; reply: Reply } => ({ step: next, reply: { intent: "why", mood: "investigating", source: "engine", say, options: [], ...more } });
  const short = text.trim().split(/\s+/).length < 9;
  if (CLAIM.test(text) && !ASKS.test(text)) return make("offered", [t(`Interesting. Shall we test a ${LIGHT} kg ball against a ${HEAVY} kg ball? Both have the same size and fall from ${HEIGHT} m.`, `বেশ তো। ${LIGHT} kg আর ${HEAVY} kg এর দুটো বল দিয়ে পরীক্ষা করি? দুটোর আকার সমান, পড়বে ${HEIGHT} m উঁচু থেকে।`), t("Which one lands first, do you think?", "তোমার কী মনে হয়, কোনটা আগে নামবে?")], { mood: "awaiting", source: "guide", options: [VACUUM, WITH] });
  if (!step || !short) return null;
  if (NO_AIR.test(text) || (step === "offered" && YES.test(text) && !AIR.test(text))) {
    const a = fallTime(LIGHT, HEIGHT, false), b = fallTime(HEAVY, HEIGHT, false);
    return make("vacuum", [t(`Without air: the ${LIGHT} kg ball needs ${s(a)} s and the ${HEAVY} kg ball ${s(b)} s. They arrive together.`, `বাতাস ছাড়া: ${LIGHT} kg এর বল নেয় ${s(a)} s, ${HEAVY} kg এর বল ${s(b)} s। দুটো একসাথে নামে।`), t("What would happen if we let the air in?", "বাতাস থাকলে কী হতো?")], { options: [WITH] });
  }
  if (AIR.test(text) || (step === "vacuum" && YES.test(text))) {
    const a = fallTime(LIGHT, HEIGHT, true), b = fallTime(HEAVY, HEIGHT, true);
    return make("air", [t(`With air: the ${LIGHT} kg ball needs ${s(a)} s and the ${HEAVY} kg ball ${s(b)} s.`, `বাতাসসহ: ${LIGHT} kg এর বল নেয় ${s(a)} s, ${HEAVY} kg এর বল ${s(b)} s।`), t("Balls of the same size meet the same air at the same speed. That push slows the light ball more, because it has less mass. So what does your sentence need to be exact?", "সমান আকারের বল সমান বেগে বাতাসের সমান বাধা পায়। হালকা বলের ভর কম, তাই সেই বাধা তাকে বেশি ধীর করে। তাহলে তোমার বাক্যটা ঠিকঠাক করতে কী যোগ করতে হবে?")], { options: [VACUUM] });
  }
  return null;
}
