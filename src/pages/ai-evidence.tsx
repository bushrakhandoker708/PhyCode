import Link from "next/link";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";

/** What is AI in PhyCode, what is not, and how each part was tested. The numbers are in docs/evidence-2026-12-24. */
const PARTS: [string, string, string][] = [
  ["Trained machine learning", "Phi Diagnose, a small text classifier that runs in your browser. It reads your explanation in the mission Escape from Earth and picks one of five teaching steps, or asks you. Experimental.", "Used in one mission"],
  ["Scientific calculations", "Orbits, braking, floating and every other simulation follow equations in code. Tests decide whether your program is right. No AI is involved.", "Everywhere"],
  ["Written explanations", "They were written in advance, with help from an AI assistant. Phi's conversations choose among them with rules. The same question gets the same answer.", "Phi, search, lessons"],
  ["Finding by meaning", "The search turns a question in English, Bengali or Banglish into a set of ideas with word lists, and shows an answer only when the ideas fit. It is not a trained model. We tested a multilingual language model for it: alone it found the right subject first in 59% of our practice questions, the word lists in 93%, though the lists had been built with those questions in view. So we did not add its 118 MB.", "Search"],
  ["Generative AI", "Optional. When a language model is connected, it may word a hint, and the page says so. None is connected on the public site.", "Off"],
];
const H2 = "mt-14 text-3xl";
/** The three results a judge asks about first. Each number is on this page further down, with its test. */
const SUMMARY = [
  {
    name: "Multilingual misconception detection",
    big: "90.8% precision on attempted diagnoses",
    small: "89 right of 98 attempted, with 98 of 150 synthetic explanations covered (65%). For the rest Phi asks a question instead. Phi Diagnose v3, a trained text classifier, English, Bengali and Banglish.",
    limit: "AI-written sentences, not students. One mission only.",
  },
  {
    name: "Automated investigation",
    big: "0 false accusations in 158 correct synthetic programs",
    small: "Two earlier versions of Phi's search, on the first two sets of new programs (285 and 138): none of the 158 correct programs was accused, and on the first set the cause was found in 83 of 103 with one mistake. Separately, the present search accused none of 214 correct programs over the second to fourth sets.",
    limit: "AI-written programs. On a later set it found only 15 of 34 causes, so Phi asks instead of naming the mistake.",
  },
  {
    name: "Comparative evaluation",
    big: "77% versus 51%",
    small: "Phi's rules against Gemma 4, a local language model, on 233 AI-generated questions about one braking lesson: 179 against 118 right.",
    limit: "One film and one small model. Whole conversations score lower: see below.",
  },
];
export default function AiEvidence() {
  return (
    <LearnFrame title="What is AI here, and how well it works" lead="The numbers come from tests in the project's code. Where we judged by reading, it says so. No real student has been measured yet.">
      <section id="evidence" className="scroll-mt-28" aria-label="Main results">
        <ul className="mt-2 grid max-w-5xl gap-4 md:grid-cols-3" data-testid="ai-summary">
          {SUMMARY.map((one) => (
            <li key={one.name} className="flex flex-col rounded-lg border border-line bg-surface/85 p-5">
              <h2 className="text-lg font-semibold text-link">{one.name}</h2>
              <p className="mt-2 font-heading text-3xl leading-tight">{one.big}</p>
              <p className="mt-3 flex-1 text-base leading-relaxed">{one.small}</p>
              <p className="mt-3 text-sm text-muted">Limits: {one.limit}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-lg">
          <a href="#film" className={TEXT_LINK}>The weaker results for whole conversations</a> ·{" "}
          <Link href="/research" className={TEXT_LINK}>Method, test programs and commands to repeat it</Link>
        </p>
      </section>

      <h2 className={H2}>Which part does what</h2>
      <dl className="mt-4 max-w-4xl divide-y divide-line" data-testid="ai-parts">
        {PARTS.map(([name, what, where]) => (
          <div key={name} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[14rem_1fr]">
            <dt className="text-lg font-semibold">
              {name}
              <span className="block text-sm font-normal text-muted">{where}</span>
            </dt>
            <dd className="text-lg leading-relaxed">{what}</dd>
          </div>
        ))}
      </dl>

      <div className="max-w-3xl space-y-4 text-lg leading-relaxed">
        <h2 className={H2}>Phi Diagnose: it answers less, to be right more often</h2>
        <p data-testid="ai-selective">
          On 150 test sentences Phi chose a teaching step for <strong>65.3%</strong> of them, and was right in <strong>90.8%</strong> of those (89 of 98). For the other 34.7% it asked a question instead. In 22 of those 52 cases it did not need to ask.
        </p>
        <p>Eleven of the 150 sentences are close to a training sentence. Without them it is right in 80 of 89. In a harder check on its training sentences, where whole ideas were held back and it could not ask, it was right in 74%.</p>

        <h3 className="mt-8 text-2xl">How the model was chosen</h3>
        <p>On 80 sentences (23 December, the same author as the training sentences): the run alone 37, keywords 51, Gemma 4 (a language model) 63, a multilingual embedding model with logistic regression 72, words with logistic regression 72, and words with a linear SVM 74. 74 against 72 is too close to call; the SVM was chosen because it is as good and far smaller.</p>
        <p data-testid="ai-harder">Then harder tests, each with new sentences frozen before scoring. They are different tests, not a line of progress: version 1 got 132 of 180, version 2 got 142 of 210, and version 3, the one in use, 89 right of the 98 it attempted, out of 150. The 92.5% of the first test belongs to an older model on an easier test.</p>
        <p>The trained part is only the classifier: word and letter features with a linear SVM. Its scores are margins, not probabilities, so it asks when nothing points clearly to one step. What your run showed is not an input of the model; it only limits which steps are allowed.</p>

        <h2 className={H2}>The search</h2>
        <p data-testid="ai-search">
          On 170 new questions about subjects PhyCode covers, the right subject was shown as the answer in <strong>124 (73%)</strong>, below our aim of 80%. It was among the first three results in 166 (98%). Two answers were misleading. All 36 questions about other things got an honest “no answer”.
        </p>
        <p>By our own reading, 117 of the 170 got a text that fully answers the question. The first version, on another set of questions, showed the right answer in 36 of 121.</p>

        <h2 id="film" className={`${H2} scroll-mt-28`}>Asking Phi beside a film</h2>
        <p data-testid="ai-film">
          These are rules, not a trained model. On 233 new AI-written questions about the film “The missing 14 metres”, Phi’s rules got <strong>179</strong> right. Gemma 4, a free language model with 7.5 billion parameters on our own computer, got 118 of the same questions. The first version of the rules got 83.
        </p>
        <p>
          Whole conversations are harder. In a later test with 25 new ones, a newer version got 101 of 150 messages right (67%), below our aim of 70%. Only two conversations were right to the end. It also said yes to two wrong statements. So Phi now says neither yes nor no to a sentence you type, and shows what the calculation gives. We have not scored the version after that change.
        </p>

        <h2 className={H2}>Finding the mistake in a program</h2>
        <p data-testid="ai-detective">
          When your answer is wrong, Phi searches for causes that give your numbers. This is a search, not a trained model. On 138 new programs, 34 with one mistake, it found the cause in <strong>15</strong>, and our older rules in 24. It pointed at a wrong cause for 7 programs, the rules for 32. It missed two of the five pass marks that we wrote down first, so Phi asks you instead of telling you what you did wrong. On an earlier set it found 83 of 103.
        </p>
        <p>
          <Link href="/phi-investigates" className={TEXT_LINK}>Try it with three wrong programs</Link>
        </p>

        <h2 className={H2}>Who wrote the test questions</h2>
        <p>
          <strong>AI-written:</strong> all sentences and questions above. The last search questions came from a second AI model that had not seen the search, but the same model also wrote part of our practice questions. Real people may ask in other ways.
        </p>
        <p>
          <strong>From people:</strong> nothing yet. So we do not know how well Phi reads real students, and we make no claim that it improves learning.
        </p>

        <h2 className={H2}>Known limits</h2>
        <ul className="ml-6 list-disc space-y-2">
          <li>Phi Diagnose knows one mission. It answers no general science question.</li>
          <li>It is weakest on reasons about energy and about when a search should stop.</li>
          <li>The search knows a limited list of subjects, and its written answers are in English.</li>
          <li>The Bengali texts have not all been checked by a second reader.</li>
        </ul>
        <p>
          <Link href="/ai-limitations" className={TEXT_LINK}>What Phi can and cannot do</Link>
        </p>
      </div>
    </LearnFrame>
  );
}
