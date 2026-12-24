/**
 * Phi as a mentor in a mission. The run gives the facts; the student's own words decide the next teaching step.
 * The model may only choose one of these actions and write two short sentences around it. It never computes a number,
 * never writes the solution, and an answer that breaks the rules is replaced by Phi's written step for the same action.
 */
export const ACTIONS = {
  energy: {
    name: "Look at the energy",
    when: "The student's words show a physics idea that is wrong or missing: thinking mass, direction or fuel after launch decides escape, or that a rocket slows forever without turning back.",
    written: "Replay one launch below the escape speed and one above it, and watch the sign of the total energy. Does a rocket with negative energy ever stop coming back?",
  },
  objective: {
    name: "Slowest, not just any",
    when: "The student knows a speed that works but thinks that finding one success is enough, or returned the first speed that escaped.",
    written: "A speed that escapes is only an upper end. Which single test could show that a slower speed also escapes?",
  },
  interval: {
    name: "Which end moves",
    when: "The student is unsure or wrong about how low and high change after a test: what a True or a False says about where the answer is.",
    written: "After escapes(mid) is True, the answer is mid or slower, so high moves to mid. After False, low moves to mid. Follow one pass with low = 10 and high = 12.",
  },
  stopping: {
    name: "When to stop",
    when: "The student is unsure when the loop should end, how epsilon is used, or which end to return.",
    written: "The loop should stop once high − low is smaller than epsilon. At that moment one end of the gap escapes and the other falls back. Check your loop, then ask: which end should your code return?",
  },
  cost: {
    name: "Right but expensive",
    when: "The student's answer is right but uses many simulations, or the student wants to test every speed.",
    written: "Each test is a whole launch. If 10 fails and 12 escapes, which one test removes half of the speeds that are left?",
  },
  clarify: {
    name: "Ask one question",
    when: "The words are too short, a guess, off the topic, or do not say enough to choose. Ask one short question instead of guessing.",
    written: "Tell me in one sentence: after your code finds a speed that escapes, what does it do next?",
  },
} as const;
export type ActionId = keyof typeof ACTIONS;
export type TeachId = Exclude<ActionId, "clarify">;
/** The reason behind each step in a student's own voice. Phi offers these when it can't tell, or when the student says it read them wrongly. */
export const REASONS: Record<TeachId, string> = {
  energy: "It was about the rocket: its mass, its direction or gravity",
  objective: "I took a speed that escapes. I didn't look for the slowest",
  interval: "I wasn't sure whether low or high should move",
  stopping: "I wasn't sure when to stop, or which end to return",
  cost: "I tested many speeds, one after another",
};
export const ACTION_IDS = Object.keys(ACTIONS) as ActionId[];

/** What each run finding allows. Physics and clarifying are always allowed: words can show more than code. */
export const ALLOWED: Record<string, ActionId[]> = {
  "first-success": ["objective", "energy", "interval", "clarify"],
  "wrong-way": ["interval", "energy", "objective", "clarify"],
  "wrong-speed": ["interval", "stopping", "energy", "clarify"],
  "returns-failing-speed": ["stopping", "interval", "energy", "clarify"],
  "stops-early": ["stopping", "interval", "objective", "clarify"],
  "slow-search": ["cost", "energy", "clarify"],
  "no-search": ["cost", "interval", "objective", "energy", "clarify"],
  "never-stops": ["interval", "stopping", "clarify"],
  name: ["clarify", "interval"],
  "python-error": ["clarify", "interval", "stopping"],
};
export const allowedFor = (finding: string): ActionId[] => ALLOWED[finding] ?? ["clarify"];

/**
 * The comparison without a model: words matched against short lists, in English, Bengali and Banglish.
 * It is the baseline that the model must beat on unseen explanations.
 */
const WORDS: Record<Exclude<ActionId, "clarify">, RegExp> = {
  energy: /\b(mass|heav|weigh|light(er)?|fuel|engine|direction|angle|gravity (always )?wins|slow(s)? (down )?forever|ভর|ভারী|জ্বালানি|দিক|vor|bhari|jalani)/i,
  objective: /\b(found (one|a speed)|any (speed|success)|first (one|speed|success)|it works|works so|returned (it|mid)|good enough|একটা পেয়েছি|কাজ করে|kaj kore|peyechi|ekta)/i,
  interval: /\b(low|high|which (side|end)|move|update|swap|half|left|right|বাম|ডান|নিচ|উপর|kon dik|kon pash)/i,
  stopping: /\b(stop|end|epsilon|precise|precision|loop condition|when to finish|থামব|কোথায় থাম|thamb|kothay tham)/i,
  cost: /\b(every speed|each speed|all speeds|one by one|slow|too many|faster way|efficient|time limit|প্রতিটা|সবগুলো|ekta ekta|shob)/i,
};
export function lexical(text: string, finding: string): ActionId {
  const allowed = allowedFor(finding);
  const words = text.trim();
  if (words.split(/\s+/).length < 3 || /\b(guess|don'?t know|no idea|জানি না|jani na)\b/i.test(words)) return "clarify";
  for (const id of allowed) if (id !== "clarify" && WORDS[id].test(words)) return id;
  return allowed[0];
}

export const RULES = `You are Phi, a calm physics and programming mentor inside a learning mission.
A student wrote a binary search for the slowest launch speed that escapes a planet. Their code was run and failed a test.
You get: the run's finding (facts from the real run), the teaching actions you may choose from, and the student's own words.
Choose the ONE action that fits what the student's words show. The words matter more than the finding: if the words show a physics misunderstanding, choose energy even when the code bug is about the search. If the words are too short or unclear, choose clarify.
Then write a reply of at most two short sentences that a 16-year-old understands, in the same language as the student (English, Bengali, or Bengali written in Latin letters).
Rules: never write code, never give the final speed or any number that is not in the finding, never say the answer is correct, end with a question.
Answer with JSON only: {"action": "<one allowed id>", "reply": "<your two sentences>"}`;

/** With `only`, the step is already chosen (by Phi Diagnose) and the model only writes the words for it. */
export function promptFor(finding: string, evidence: string, text: string, only?: ActionId): string {
  const allowed = only ? [only] : allowedFor(finding);
  return [
    `Finding: ${finding}. ${evidence}`,
    "Allowed actions:",
    ...allowed.map((id) => `- ${id}: ${ACTIONS[id].when}`),
    `Student's words: """${text}"""`,
  ].join("\n");
}

/** The shape the model must answer in, for providers that can enforce it. The step must be one this run allows. */
export const schemaFor = (finding: string, only?: ActionId) => ({
  type: "object",
  properties: { action: { type: "string", enum: only ? [only] : allowedFor(finding) }, reply: { type: "string" } },
  required: ["action", "reply"],
});

/**
 * Reads the model's answer in two parts that are judged apart: the teaching step it chose, and the words it wrote.
 * A step outside the allowed list gives no step. Words that break a rule give no words, and the written step is shown instead.
 */
export function readReply(raw: string, finding: string, known = ""): { action: ActionId | null; reply: string | null } {
  const none = { action: null, reply: null };
  const match = /\{[\s\S]*\}/.exec(raw);
  if (!match) return none;
  let data: unknown;
  try {
    data = JSON.parse(match[0]);
  } catch {
    return none;
  }
  const { action, reply } = (data ?? {}) as { action?: unknown; reply?: unknown };
  const step = typeof action === "string" && allowedFor(finding).includes(action as ActionId) ? (action as ActionId) : null;
  const text = typeof reply === "string" ? reply.trim() : "";
  const fine =
    text.length > 0 && text.length <= 420 &&
    // No code and no HTML in a reply.
    !/```|<\/?[a-z]|\bdef |\bwhile\b[^.?!]*:|\b(low|high|mid)\s*=\s*[\w(]/i.test(text) &&
    // Every number with a decimal point or of three digits or more must come from the run or the student.
    (text.match(/\d+\.\d+|\d{3,}/g) ?? []).every((n) => known.includes(n));
  return { action: step, reply: step && fine ? text : null };
}
/** Both parts, or nothing. */
export function parseReply(raw: string, finding: string, known = ""): { action: ActionId; reply: string } | null {
  const { action, reply } = readReply(raw, finding, known);
  return action && reply ? { action, reply } : null;
}
