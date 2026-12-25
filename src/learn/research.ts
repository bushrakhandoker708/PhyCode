/** The numbers of /research. tests/research.mjs works every one of them out again from the saved answers. */
export const SEVEN: { key: string; name: string; what: string; right: number; wrong: number; accused: number }[] = [
  { key: "rules", name: "Rules", what: "Compare the numbers of the run with known patterns", right: 63, wrong: 13, accused: 0 },
  { key: "code model", name: "Small model, reads the code", what: "Trained on 536 programs", right: 8, wrong: 4, accused: 2 },
  { key: "run model", name: "Small model, reads the run", what: "The same programs, but it sees numbers", right: 47, wrong: 11, accused: 0 },
  { key: "hybrid", name: "Rules, then the small model", what: "The model speaks when the rules are silent", right: 68, wrong: 18, accused: 0 },
  { key: "gemma code", name: "Gemma 4, reads the code", what: "A language model on our own computer", right: 46, wrong: 48, accused: 8 },
  { key: "gemma both", name: "Gemma 4, code and numbers", what: "The same, and it sees the run", right: 58, wrong: 42, accused: 9 },
  { key: "rules gemma", name: "Rules, then Gemma 4", what: "Gemma speaks when the rules are silent", right: 72, wrong: 24, accused: 0 },
];
type Way = { right: number; asked: number; wrong: number; accused: number };
export const TESTS: { name: string; who: string; programs: number; one: number; valid: number; rules: Way; search: Way | null; score?: string }[] = [
  { name: "Test 2", who: "115 by our assistant, 170 by a second AI", programs: 285, one: 103, valid: 102, rules: { right: 53, asked: 0, wrong: 39, accused: 0 }, search: { right: 83, asked: 2, wrong: 15, accused: 0 }, score: "v2/first-score.json" },
  { name: "Test 3", who: "all by a second AI", programs: 138, one: 34, valid: 56, rules: { right: 24, asked: 0, wrong: 32, accused: 0 }, search: { right: 15, asked: 3, wrong: 7, accused: 0 }, score: "v3/first-score.json" },
];
/** The fourth test counts where each way points, because the app only asks. A question counts as right if the true kind is in it. */
export const TEST4 = { programs: 132, mistakes: 35, valid: 56, rules: { right: 21, wrong: 20, accused: 0 }, search: { right: 25, wrong: 4, accused: 0 }, silent: 9, score: "v4/first-score.json" };
export const FAILURES: { file: string; n: number; title: string; code: string; label: string; said: string; truth: string }[] = [
  { file: "v3/frozen.txt", n: 132, title: "A unit that looks like a number", code: "return final_temperature_val * 1.8", label: "units", said: "Phi's search pointed at a wrong constant number.", truth: "1.8 is the step from Celsius to Fahrenheit. The numbers of both mistakes are the same." },
  { file: "v3/frozen.txt", n: 17, title: "Multiplying where the physics divides", code: "return v * (v * mu * 9.81) / 2", label: "swapped", said: "It pointed at missing brackets.", truth: "The student really multiplies by the grip. The brackets are there, only the operation is wrong." },
  { file: "v3/frozen.txt", n: 40, title: "A confused program", code: "time_needed_for_stop = (v**2) / (2 * a)", label: "none", said: "It offered brackets or a wrong power.", truth: "The program calls a distance a time. By chance this gives the same numbers as missing brackets." },
];
export const PRINTS = [
  { name: "Test 1, 114 programs", file: "tests/detective-eval/frozen.txt", sha: "9509f409ed5228f37d24c9057172082ff46f759df741dfb90b13f677246e45e9" },
  { name: "Test 2, part A", file: "tests/detective-eval/v2/part-a.txt", sha: "a546d1d50b380448b99bed640dc3983e8bc06b64ea9ac2723c187782fa80e880" },
  { name: "Test 2, part B", file: "tests/detective-eval/v2/part-b.txt", sha: "c1a81d20e9406859fb6ba27472bfe65928890034b60698cc60792d699ce6bf41" },
  { name: "Test 3", file: "tests/detective-eval/v3/frozen.txt", sha: "4aa45eb72363e4320a0f7985b6a06bbd23a09661335dbed6988aaf525c02ea0f" },
  { name: "Test 4", file: "tests/detective-eval/v4/frozen.txt", sha: "bc58983f67d8d8639675657d9c24db7d3c4780cef6cb8552d5fb15c56526adaf" },
];
const NODE = "node --no-warnings --experimental-strip-types";
export const COMMANDS = [
  `${NODE} tests/research.mjs`,
  `${NODE} tests/detective-eval/summary.mjs`,
  `${NODE} tests/investigator.mjs`,
  `${NODE} tests/detective-eval/choice.mjs`,
  `${NODE} tests/detective-eval/v2/score.mjs docs/evidence-2026-12-24/detective/v3/shares.json out.json v3/frozen.txt`,
  `${NODE} tests/detective-eval/v4/marks.mjs v4/frozen.txt`,
];
