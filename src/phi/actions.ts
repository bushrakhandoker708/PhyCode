import { CHAPTERS, chapterPath } from "../learn/chapters.ts";
import { CLAIMS } from "../learn/claims.ts";
import { EQUATIONS } from "../learn/equations.ts";
import { onlyEnglish, t, type T } from "./words.ts";

/**
 * Everything Phi may do on a page. Nothing else can be done: an id that is not in this list is refused.
 * Phi opens pages, points at things and scrolls. It never submits, deletes, changes an account or spends anything.
 */
export interface Action {
  id: string;
  what: T;
  /** Where the target is. Without it, the target is on the page that is open now. */
  href?: string;
  /** A fixed selector. Never made from text that somebody typed. */
  target?: string;
  /** Said when the target is not there. */
  missing?: T;
  /** The page listens for this and shows the target. */
  event?: "phi:rewind" | "phi:replay" | "phi:show-range" | "phi:show-last" | "phi:show-code" | "phi:show-graph";
  /** Words that lead here. */
  words?: RegExp;
}

const GO: Action[] = [
  { id: "home", what: t("Open my start page", "আমার শুরুর পাতা খোলো"), href: "/", words: /\b(home|start page|dashboard)\b|হোম/ },
  { id: "learn", what: t("Open the books", "বইগুলো খোলো"), href: "/learn", words: /\b(books?|chapters?|lessons?|library)\b|বই|অধ্যায়/ },
  { id: "experiment", what: t("Open the experiments", "পরীক্ষাগুলো খোলো"), href: "/experiment", words: /\b(equations?|explorer)\b|সূত্র/ },
  { id: "my-code", what: t("Check my code", "আমার কোড পরীক্ষা করো"), href: "/practice/debug", words: /\b(debugger|check (my )?code|code checker|my code|test (a|my) function)\b/ },
  { id: "problems", what: t("Open the coding problems", "কোডিং সমস্যা খোলো"), href: "/practice", words: /\b(coding problems?|problems?|c\+\+)\b|সমস্যা/ },
  { id: "my-mistakes", what: t("Show my mistakes", "আমার ভুলগুলো দেখাও"), href: "/review", target: "#mistakes", words: /\b(mistakes?|errors?)\b|ভুল/ },
  { id: "my-cards", what: t("Show the cards that are due", "আজকের কার্ড দেখাও"), href: "/review", target: "#due", words: /\b(cards?|flashcards?)\b|কার্ড/ },
  { id: "my-session", what: t("Start a revision session", "রিভিশন শুরু করো"), href: "/review", target: "#session", words: /\b(revis\w+|exam|study session)\b|রিভিশন|পরীক্ষার প্রস্তুতি/ },
  { id: "my-notes", what: t("Show my notes", "আমার নোট দেখাও"), href: "/review", target: "[data-testid=notes]", words: /\b(notes?)\b|নোট/ },
  { id: "my-profile", what: t("Open my profile", "আমার প্রোফাইল খোলো"), href: "/profile", words: /\b(profile|account|my name|password)\b|প্রোফাইল/ },
  { id: "phi", what: t("Open Phi's settings and memory", "ফাইয়ের সেটিংস ও স্মৃতি খোলো"), href: "/phi", words: /\b(settings?|languages?|forget|delete what you|memory|what do you know about me|remember)\b|সেটিংস|স্মৃতি/ },
  { id: "orbit-lab", what: t("Open the Gravity Lab", "গ্র্যাভিটি ল্যাব খোলো"), href: "/gravity.html", words: /\b(gravity lab|orbit lab|lab|simulat\w+|launch radius|launch)\b|সিমুলেশন/ },
];

const POINT: Action[] = [
  { id: "see-code", what: t("Show me my code", "আমার কোড দেখাও"), target: "[data-phi=code]", missing: t("There is no code on this page.", "এই পাতায় কোনো কোড নেই।") },
  { id: "see-reads", what: t("Show me", "দেখাও"), target: "[data-testid=reads]", missing: t("Test your code first. Then I can point at the line.", "আগে কোড পরীক্ষা করো, তারপর আমি লাইনটা দেখাতে পারব।") },
  { id: "see-test", what: t("Show the test", "পরীক্ষাটা দেখাও"), target: "[data-testid=counterexample]", missing: t("There is no failed test on this page.", "এই পাতায় কোনো ব্যর্থ পরীক্ষা নেই।") },
  { id: "see-compare", what: t("Visualise the error", "ভুলটা ছবিতে দেখাও"), target: "[data-testid=compare]", missing: t("There is no drawing for this mistake.", "এই ভুলের কোনো ছবি নেই।") },
  { id: "see-sliders", what: t("Show the controls", "নিয়ন্ত্রণগুলো দেখাও"), target: "[data-testid=explorer] input[type=range]", missing: t("There are no sliders on this page.", "এই পাতায় কোনো স্লাইডার নেই।") },
  { id: "see-question", what: t("Show the question", "প্রশ্নটা দেখাও"), target: "[data-testid=question]", missing: t("There is no question on this page.", "এই পাতায় কোনো প্রশ্ন নেই।") },
  { id: "rewind", what: t("Rewind to that moment", "সেই মুহূর্তে ফিরে যাও"), event: "phi:rewind", target: "[data-testid=counterfactual]", missing: t("There is no run to rewind on this page.", "এই পাতায় ফেরানোর মতো কোনো রান নেই।") },
  { id: "replay", what: t("Watch the run again", "রানটা আবার দেখো"), event: "phi:replay", target: "[data-testid=dual-visualiser]", missing: t("There is no replay on this page yet.", "এই পাতায় এখনো কোনো রিপ্লে নেই।") },
  { id: "show-range", what: t("Show me the open range", "খোলা অংশটা দেখাও"), event: "phi:show-range", target: "[data-testid=seek-range]", missing: t("There is no search range on this page.", "এই পাতায় খোঁজার কোনো অংশ নেই।") },
  { id: "show-last", what: t("Show my last launch", "আমার শেষ উৎক্ষেপণ দেখাও"), event: "phi:show-last", target: "[data-testid=seek-flight]", missing: t("There is no launch to show yet.", "দেখানোর মতো উৎক্ষেপণ এখনো নেই।") },
  { id: "show-graph", what: t("Show me on the graph", "গ্রাফে দেখাও"), event: "phi:show-graph", target: "[data-testid=energy-graph]", missing: t("There is no graph on this page yet.", "এই পাতায় এখনো কোনো গ্রাফ নেই।") },
  { id: "show-code", what: t("Show it in the code", "কোডে দেখাও"), event: "phi:show-code", target: "[data-testid=seek-code]", missing: t("The code is not on the page yet.", "কোডটা এখনো পাতায় নেই।") },
  { id: "see-card", what: t("Keep this as a revision card", "এটা রিভিশন কার্ড করে রাখো"), target: "[data-testid=card-draft]", missing: t("Repair the code first. Then the card can hold your own correct line. Your mistake is already kept in Review.", "আগে কোডটা ঠিক করো, তাহলে কার্ডে তোমার সঠিক লাইনটা থাকবে। ভুলটা রিভিউতে রাখা আছে।") },
];

export const ACTIONS: Action[] = [
  ...GO,
  ...POINT,
  ...CHAPTERS.map(({ book, chapter }) => ({ id: `chapter:${chapter.id}`, what: onlyEnglish(`Read: ${chapter.title}`), href: chapterPath(book, chapter) })),
  ...EQUATIONS.map(({ id, title }) => ({ id: `equation:${id}`, what: onlyEnglish(`Try it: ${title}`), href: `/experiment/${id}`, target: "[data-testid=explorer]" })),
  ...EQUATIONS.map(({ id, title }) => ({ id: `code:${id}`, what: onlyEnglish(`Write it in Python: ${title}`), href: `/practice/debug?model=${id}` })),
  ...CLAIMS.map(({ id, title }) => ({ id: `claim:${id}`, what: onlyEnglish(`Test the claim: ${title}`), href: `/experiment/claims/${id}` })),
];

export const actionById = (id: string) => ACTIONS.find((action) => action.id === id);
export const GO_ACTIONS = GO;
