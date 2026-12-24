import { CONCEPTS } from "../learn/concepts.ts";
import { EQUATIONS, findEquation, type ConceptId } from "../learn/equations.ts";
import { spell, termIn } from "./glossary.ts";
import { LESSONS } from "./teach.ts";
import { IDEAS, OUTSIDE } from "./words.ts";

/** Finds out what a typed question wants. Fixed patterns, English and Bengali, no AI. */
export type Intent =
  | "greet" | "thanks" | "concept" | "simple" | "maths" | "trace" | "hint" | "why" | "test" | "equation" | "compare" | "claim" | "find" | "plan" | "mistakes" | "card" | "similar"
  | "teach" | "lessons" | "explanation" | "cause" | "blocked" | "evidence" | "exam" | "term" | "outside" | "unknown" | "selection"
  // Handled by the conversation (talk.ts), not by the page answers (brain.ts).
  | "plain" | "example" | "more" | "wrong" | "derive" | "show" | "confused" | "translate" | "note" | "calculate" | "found" | "topic" | "resume" | "stop" | "again" | "mark" | "experiment" | "lesson" | "video" | "happened" | "next" | "partner";

export const nearestConcept = (text: string): { id: ConceptId; size: number } | undefined => {
  let best: { id: ConceptId; size: number } | undefined;
  for (const { id } of CONCEPTS) {
    // The longer match is the more exact one: "kinetic energy" before "energy".
    const size = IDEAS[id].words.exec(text)?.[0].length ?? 0;
    if (size > (best?.size ?? 0)) best = { id, size };
  }
  return best;
};
export const conceptIn = (text: string): ConceptId | undefined => nearestConcept(text)?.id;

const CLAIM_WORDS: [string, RegExp][] = [
  ["circle-proof", /\bcirc(le|ular)\b.{0,50}\b(proves?|proof|means|shows|correct)\b|\b(proves?|proof)\b.{0,50}\bcirc(le|ular)/],
  ["golden-angle", /137[.,]?5|golden angle/],
  ["rough-data", /\b(data|measurements?)\b.{0,40}\b(shows?|proves?|follow|fits?|enough)\b/],
  ["best-angle", /\b45\b.{0,40}\b(always|best|max\w*|farthest|furthest)\b|\b(always|best|max\w*)\b.{0,40}\b45\b/],
  ["heavy-sinks", /\b(heav(y|ier)|weigh\w*)\b.{0,50}\bsinks?\b|ভারী.{0,20}ডোবে/],
  ["heavy-falls", /(ভর|ওজন).{0,25}(বাড়|বেশি).{0,25}পড়ে|\b(more|bigger|greater|increas\w*|rais\w*)\b.{0,15}\bmass\b.{0,30}\b(fall|drop|land)\w*|\bmass\b.{0,15}\b(raise|more|increas\w*)\b.{0,30}\b(fall|drop|land)\w*/],
  ["heavy-falls", /\bheav(y|ier)\b.{0,50}\b(fall|land|drop|reach\w* the ground|hits? the ground)\w*|ভারী.{0,20}পড়ে/],
  ["double-speed", /\b(doubl|twice)\w*.{0,40}\b(speed|fast)\b.{0,60}\b(energy|four|4)\b/],
  ["satellite-mass", /\bsatellites?\b.{0,80}\b(heav\w*|mass|same speed)/],
  ["satellite-mass", /\b(heav\w*|mass)\b.{0,40}\bsatellites?\b/],
  ["inverse-square", /\b(gravity|pull)\b.{0,60}\b1 ?\/ ?r\b(?! ?(\^|\*|²))/],
];
/** Questions that name a checked idea without its name: a data structure for collisions, or a planet's mass and the answer of a launch. */
export function pointedTerm(text: string): string | undefined {
  if (/\bdata structures?\b.{0,50}\bcollisions?\b|\bcollisions?\b.{0,50}\bdata structures?\b/.test(text)) return "priority queue";
  if (/\b(planet|rocket)\b.{0,60}\bmass\b|\bmass\b.{0,60}\b(planet|rocket)\b/.test(text) && /\b(answer|speed|escape\w*|launch\w*|stays? the same)\b/.test(text)) return "escape velocity";
}
export const claimIn = (text: string) => CLAIM_WORDS.find(([, words]) => words.test(text))?.[0];

export const minutesIn = (text: string) => {
  const latin = text.replace(/[০-৯]/g, (digit) => String("০১২৩৪৫৬৭৮৯".indexOf(digit)));
  const hit = /(\d{1,3})\s*-?\s*(min|মিনিট|hour|ঘণ্টা)/.exec(latin);
  return hit ? Number(hit[1]) * (/hour|ঘণ্টা/.test(hit[2]) ? 60 : 1) : null;
};

/** The first match wins, so the order is part of the meaning. */
export function route(raw: string, here: { hasCode: boolean; equation?: string }): { intent: Intent; arg?: string } {
  const text = raw.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").trim();
  const near = nearestConcept(text);
  const concept = near?.id;
  const found = termIn(text);
  // "Centripetal force" is more exact than "force".
  const term = found && found.size > (near?.size ?? 0) ? found.item.id : undefined;
  const lesson = LESSONS.find((item) => item.concept === concept)?.id;
  if (text.length < 25 && /^(hi|hello|hey|salam)\b|^(হ্যালো|হাই|সালাম)/.test(text)) return { intent: "greet" };
  if (text.length < 25 && /^(thanks?|thank you|ok|okay|great)\b|^ধন্যবাদ/.test(text)) return { intent: "thanks" };
  if (/\b(can'?t|cannot|unable to|why (won'?t|doesn'?t)).{0,30}\b(submit|continue|press|click|finish|go on)\b|\bbutton\b.{0,20}\b(grey|gray|disabled)\b|(জমা|সাবমিট).{0,20}(পারছি না|হচ্ছে না)/.test(text)) return { intent: "blocked" };
  if (/\b(teach you|teach phi|let me (teach|explain))\b|শেখাব|শেখাতে চাই/.test(text)) return lesson ? { intent: "teach", arg: lesson } : { intent: "lessons" };
  if (minutesIn(text) !== null || /\bwhat (should|shall|do|can) i (study|do|learn|revise)\b|\bwhat('?s| is)? next\b|\bplan\b.{0,20}\b(session|study|revision)\b|কী পড়ব|কি পড়ব|এরপর কী/.test(text)) return { intent: "plan", arg: String(minutesIn(text) ?? 15) };
  if (/\b(review|revise|practi[sc]e|see|find|look at|where)\b.{0,20}\bmistakes?\b|ভুলগুলো/.test(text)) return { intent: "mistakes" };
  if (/\b(you('?re| are) wrong|that('?s| is) (wrong|not right)|are you sure|prove it|how do you know|your (evidence|source))\b|তুমি ভুল|প্রমাণ দাও|কীভাবে জানো/.test(text)) return { intent: "evidence" };
  if (/\b(make|create|save|turn)\b.{0,25}\b(flash ?)?cards?\b|কার্ড (বানাও|করো)/.test(text)) return { intent: "card" };
  if (
    /\b(my|this|the) ?(python )?(code|function|program|formula|answer|result|simulation|line)\b.{0,60}\b(wrong|incorrect|fail\w*|not work\w*|error|bug|broken|constant|differ\w*)\b|\b(wrong|bug|error|mistake)\b.{0,30}\b(my|this|the) (code|function|program|formula|line)\b|\bdebug\b|কোড.{0,20}(ভুল|কাজ করছে না)/.test(text) ||
    /\borbit\b.{0,20}\b(collapse|crash|spiral)/.test(text) && here.hasCode
  )
    return { intent: "why" };
  if (here.hasCode && /\b(trace|step by step|line by line)\b|ধাপে ধাপে/.test(text)) return { intent: "trace" };
  if (/\bhint\b|ইঙ্গিত/.test(text)) return { intent: "hint" };
  const asks = /^(why|how|what|where|when|কেন|কীভাবে)/.test(text);
  if (/\b(ai|chatgpt|someone|friend|website|teacher|video) (says?|said|claims?|told)\b|\b(is it|is that|is this) (really )?(true|right|correct)\b|\btrue or false\b|\bverify\b|সত্যি কি|এটা কি ঠিক/.test(text) || (claimIn(text) && !asks)) return { intent: "claim", arg: claimIn(text) };
  // "Find the slowest speed" is a search to do, not a page to open.
  if (/\b(where|open|go to|take me|show me|navigate|how do i (get|go|change|set|use|see|open))\b|^(please )?find\b|\bfind (the|my|a) (page|lesson|chapter|experiment|book|setting|note)|কোথায়|খোলো|নিয়ে চলো/.test(text) && !/\bwhere does .{0,40} come from\b/.test(text)) return { intent: "find", arg: raw };
  const pointed = pointedTerm(text);
  if (pointed && !term) return { intent: "term", arg: pointed };
  if (!term && OUTSIDE.test(text)) return { intent: "outside" };
  if (/\b(test me|quiz|ask me|practice question)\b|প্রশ্ন করো|পরীক্ষা নাও/.test(text)) return { intent: "test", arg: concept };
  if (/\b(difference between|compare|versus|vs)\b|পার্থক্য|তুলনা/.test(text)) return { intent: "compare", arg: raw };
  if (term) return { intent: "term", arg: term };
  if (/=|\bequations?\b|\bformulas?\b|\bderiv\w+\b|সূত্র/.test(text)) {
    const typed = /[A-Za-z]\w{0,3}\s*=\s*[^,?]+/.exec(raw)?.[0].replace(/\s+(mean|work|do|explain|please|about)\b.*$/i, "").trim();
    const match = typed ? findEquation(typed) : null;
    if (match && match.kind !== "none") return { intent: "equation", arg: match.equation.id };
    const known = EQUATIONS.find((e) => e.concept === concept)?.id ?? (typed ? undefined : here.equation);
    return known ? { intent: "equation", arg: known } : { intent: "unknown" };
  }
  if (/\b(simpl\w*|easier|like i'?m (5|five)|(don'?t|do not) (understand|get)( it| this)?|confus\w*|explain (this|it))\b|সহজ|বুঝি না|বুঝতে পারছি না/.test(text)) return { intent: "simple", arg: concept };
  return concept ? { intent: "concept", arg: concept } : { intent: "unknown" };
}

/** The same, but small typing mistakes are repaired when the question makes no sense without that. `read` is what Phi took it for. */
export function understand(raw: string, here: { hasCode: boolean; equation?: string }): { intent: Intent; arg?: string; read?: string } {
  const first = route(raw, here);
  if (first.intent !== "unknown") return first;
  const read = spell(raw);
  const second = read === raw ? first : route(read, here);
  return second.intent === "unknown" ? first : { ...second, read };
}
