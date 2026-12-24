/**
 * Phi Diagnose in the browser: the trained classifier from tests/diagnose/export.py, run on the student's own words.
 * It reproduces scikit-learn's TfidfVectorizer (words 1-2, letters inside words 2-5, sublinear tf, L2) and LinearSVC exactly;
 * tests/diagnose-parity.mjs checks the scores against Python's on the sealed set and on hard inputs.
 *
 * It only chooses a teaching step, and only one that the run allows. It writes no text and computes no physics.
 * Its scores are SVM margins, not probabilities, so they are never shown as a percentage.
 */

export interface DiagnoseModel {
  name: string;
  version: number;
  kind: string;
  trained: string;
  training: { file: string; rows: number; sha256: string; synthetic: boolean };
  evidence: boolean;
  evidenceWeight: number;
  findings: string[];
  /** Below this gap between the two best allowed steps, Phi asks a question instead of guessing. Chosen by cross-validation on the training set. */
  margin: number;
  /** The asking rule of this model, chosen on the development set (tests/diagnose/choose.mjs). Without it, ASK and `margin` hold. */
  ask?: { minWords: number; margin: number; weakBelow: number };
  classes: string[];
  allowed: Record<string, string[]>;
  words: { terms: string[]; idf: number[] };
  chars: { terms: string[]; idf: number[] };
  coef: number[][];
  intercept: number[];
  sealed?: { withMargin: { right: number; pairs: number }; withoutMargin: { right: number; pairs: number }; of: number };
}

export interface Diagnosis {
  /** The chosen step, always one the run allows. */
  step: string;
  /** True when Phi asks instead of choosing. `reason` says why. */
  unsure: boolean;
  /** Why Phi asks: too few words, no word it knows, nothing points clearly to a step, or two parts point to two different steps. */
  reason?: "short" | "unknown" | "weak" | "mixed" | "close";
  /** For "mixed": the two steps the two parts point to, best first. */
  mixed?: [string, string];
  /** When Phi asks: the two most likely teaching steps, best first, so its question can name both. */
  two?: [string, string];
  /** The step the model would have picked without the "not sure" rule. */
  best: string;
  /** Gap between the two best allowed steps (an SVM margin, not a probability). */
  gap: number;
  scores: Record<string, number>;
  ms: number;
}

/** Python's str.isalnum() or "_": the characters of scikit-learn's default token pattern (?u)\b\w\w+\b. Bengali vowel signs are not among them. */
const WORD = new RegExp("[\\p{L}\\p{N}_]", "u");

/** scikit-learn's word tokens: runs of two or more word characters. */
export function wordTokens(text: string): string[] {
  const out: string[] = [];
  let run: string[] = [];
  for (const ch of Array.from(text)) {
    if (WORD.test(ch)) run.push(ch);
    else {
      if (run.length >= 2) out.push(run.join(""));
      run = [];
    }
  }
  if (run.length >= 2) out.push(run.join(""));
  return out;
}

/** Python's str.split() with no argument: splits on any Unicode whitespace and drops empty pieces. */
const SPACE = new RegExp("[\\s\\u001c-\\u001f\\u0085]+", "u");

/** scikit-learn's char_wb analyzer: letter groups of each word padded with one space each side. */
export function charGrams(text: string, min = 2, max = 5): string[] {
  const out: string[] = [];
  for (const word of text.split(SPACE).filter(Boolean)) {
    const w = Array.from(` ${word} `);
    for (let n = min; n <= max; n++) {
      let offset = 0;
      out.push(w.slice(offset, offset + n).join(""));
      while (offset + n < w.length) {
        offset += 1;
        out.push(w.slice(offset, offset + n).join(""));
      }
      if (offset === 0) break;
    }
  }
  return out;
}

const index = (terms: string[]) => new Map(terms.map((term, i) => [term, i]));
const cache = new WeakMap<DiagnoseModel, { words: Map<string, number>; chars: Map<string, number> }>();

/** One TF-IDF block: counts, 1 + log, times idf, then L2 normalised, as a sparse map from column to value. */
function tfidf(grams: string[], vocabulary: Map<string, number>, idf: number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const gram of grams) {
    const column = vocabulary.get(gram);
    if (column !== undefined) counts.set(column, (counts.get(column) ?? 0) + 1);
  }
  let norm = 0;
  const values = new Map<number, number>();
  counts.forEach((count, column) => {
    const value = (1 + Math.log(count)) * idf[column];
    values.set(column, value);
    norm += value * value;
  });
  norm = Math.sqrt(norm);
  if (norm > 0) values.forEach((value, column) => values.set(column, value / norm));
  return values;
}

/** The SVM's score for every class: the same numbers as decision_function in Python. */
export function scores(model: DiagnoseModel, text: string, finding: string): number[] {
  let vocab = cache.get(model);
  if (!vocab) cache.set(model, (vocab = { words: index(model.words.terms), chars: index(model.chars.terms) }));
  // Lowered twice, as in training: once by the script and once by the vectorizer.
  const lowered = text.toLowerCase();
  const tokens = wordTokens(lowered);
  const grams = [...tokens, ...tokens.slice(0, -1).map((token, i) => `${token} ${tokens[i + 1]}`)];
  const words = tfidf(grams, vocab.words, model.words.idf);
  const chars = tfidf(charGrams(lowered), vocab.chars, model.chars.idf);
  const offset = model.words.terms.length;
  return model.classes.map((_, k) => {
    const row = model.coef[k];
    let sum = model.intercept[k];
    words.forEach((value, column) => (sum += row[column] * value));
    chars.forEach((value, column) => (sum += row[offset + column] * value));
    if (model.evidence) {
      const at = model.findings.indexOf(finding);
      if (at >= 0) sum += row[offset + model.chars.terms.length + at] * model.evidenceWeight;
    }
    return sum;
  });
}

/** The best step that the run allows; a question when the best two are too close. */
/**
 * The rule for asking instead of choosing. The two numbers were chosen on tests/diagnose/uncertainty-dev.json, written after
 * tests/diagnose/uncertainty-test.json was frozen; the test file is only ever measured, never tuned on.
 */
export const ASK = {
  /** Fewer words than this: too little to tell what the student was thinking. */
  minWords: 3,
  /** The best teaching step must score above this (an SVM margin) or nothing points clearly to it. */
  weakBelow: -0.45,
  /** A part of the explanation points to a step when that step scores above partScore and leads the next one by partLead. */
  partScore: 0.1,
  partLead: 0.3,
};

/** Where a second idea often starts: punctuation, and joining words in English, Bengali and Banglish (whole words only, any number in a row). */
const PARTS = new RegExp("[,;.!?\u0964]+|(?<![\\p{L}\\p{N}_])(?:and|also|but|anyway|plus|আর|এবং|কিন্তু|আবার|ar|abar|kintu|ebong)(?![\\p{L}\\p{N}_])", "giu");
const split = (text: string) => text.replace(PARTS, "|").split("|");

const best = (model: DiagnoseModel, text: string, finding: string, steps: string[]) => {
  const raw = scores(model, text, finding);
  const by = Object.fromEntries(model.classes.map((name, k) => [name, raw[k]]));
  const ranked = [...steps].sort((a, b) => by[b] - by[a]);
  return { by, ranked, lead: ranked.length > 1 ? by[ranked[0]] - by[ranked[1]] : Infinity };
};

export function diagnose(model: DiagnoseModel, text: string, finding: string): Diagnosis {
  const started = typeof performance !== "undefined" ? performance.now() : Date.now();
  const words = text.slice(0, 400);
  const allowed = model.allowed[finding] ?? ["clarify"];
  const { by, ranked, lead: gap } = best(model, words, finding, allowed);
  const teaching = allowed.filter((step) => step !== "clarify");
  const top = [...teaching].sort((a, b) => by[b] - by[a])[0];
  if (!cache.get(model)) scores(model, "", finding);
  const known = cache.get(model)!.words;
  const tokens = wordTokens(words.toLowerCase());
  const rule = { minWords: ASK.minWords, margin: model.margin, weakBelow: ASK.weakBelow, ...model.ask };
  // "low=mid" is one piece between spaces, but two words to read.
  const size = Math.max(words.trim().split(/\s+/).filter(Boolean).length, model.ask ? tokens.length : 0);
  let reason: Diagnosis["reason"];
  let mixed: [string, string] | undefined;
  // None of these rules touches a score: they only decide when the scores are not enough to choose.
  if (size < rule.minWords) reason = "short";
  else if (!tokens.some((token) => known.has(token))) reason = "unknown";
  else if (ranked[0] === "clarify") reason = undefined; // the model itself chose to ask
  else if (gap < rule.margin) reason = "close";
  else if (top && by[top] < rule.weakBelow) reason = "weak";
  else {
    // Two parts of the explanation that each point clearly to a different step: two ideas at once, so Phi asks which.
    const pointed = split(words)
      .map((part) => part?.trim() ?? "")
      .filter((part) => part.split(/\s+/).length >= ASK.minWords)
      .map((part) => best(model, part, finding, teaching))
      .filter((part) => part.by[part.ranked[0]] > ASK.partScore && part.lead >= ASK.partLead)
      .map((part) => part.ranked[0]);
    const different = pointed.filter((step, i) => pointed.indexOf(step) === i);
    if (different.length > 1) {
      reason = "mixed";
      mixed = [different[0], different[1]].sort((a, b) => by[b] - by[a]) as [string, string];
    }
  }
  const unsure = (Boolean(reason) || ranked[0] === "clarify") && allowed.includes("clarify");
  const ms = (typeof performance !== "undefined" ? performance.now() : Date.now()) - started;
  const order = [...teaching].sort((a, b) => by[b] - by[a]);
  const two = unsure && order.length > 1 ? (mixed ?? ([order[0], order[1]] as [string, string])) : undefined;
  return { step: unsure ? "clarify" : ranked[0], unsure, reason: unsure ? reason : undefined, mixed, two, best: ranked[0], gap, scores: by, ms };
}

/** Checks that a downloaded file has the shape this code needs, so a broken or old file is refused, never half used. */
export function validModel(value: unknown): value is DiagnoseModel {
  const m = value as DiagnoseModel;
  return Boolean(
    m && m.name === "Phi Diagnose" && Number.isInteger(m.version) && Array.isArray(m.classes) && m.classes.length > 1 &&
      Array.isArray(m.words?.terms) && m.words.terms.length === m.words.idf?.length && Array.isArray(m.chars?.terms) && m.chars.terms.length === m.chars.idf?.length &&
      Array.isArray(m.coef) && m.coef.length === m.classes.length && m.intercept?.length === m.classes.length &&
      m.coef.every((row) => row.length === m.words.terms.length + m.chars.terms.length + (m.evidence ? m.findings.length : 0)),
  );
}

export const MODEL_URL = "/models/phi-diagnose-v2.json";
let loading: Promise<DiagnoseModel | null> | null = null;

/** Loads the model once per page. Null when it cannot be loaded or is not valid: then Phi says it gives written guidance, not a diagnosis. */
export function loadModel(url = MODEL_URL): Promise<DiagnoseModel | null> {
  if (!loading)
    loading = fetch(url)
      .then((response) => (response.ok ? response.json() : null))
      .then((json) => (validModel(json) ? json : null))
      .catch(() => null)
      .then((model) => {
        if (!model) loading = null; // Try again next time, for example after going back online.
        return model;
      });
  return loading;
}
