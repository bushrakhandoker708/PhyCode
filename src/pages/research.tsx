import Link from "next/link";
import LearnFrame, { TEXT_LINK } from "@/components/Learn/LearnFrame";
import HowPhi from "@/components/Phi/HowPhi";
import { COMMANDS, FAILURES, PRINTS, SEVEN, TEST4, TESTS } from "@/learn/research";

const REPO = "https://github.com/bushrakhandoker708/PhyCode/blob/forgehacks-dec-2026/";
const PARTS = [["how", "How Phi investigates mistakes"], ["seven", "Seven approaches we tested"], ["rejected", "Why we rejected the higher score"], ["failures", "What Phi still gets wrong"], ["again", "Run our experiments again"], ["people", "Tests with people"]] as const;
const CELL = "py-2 pr-4 align-top";
const Head = ({ i }: { i: number }) => (
  <h2 id={PARTS[i][0]} className="mb-4 mt-16 scroll-mt-28 text-3xl">
    <span className="mr-3 text-link">0{i + 1}</span>
    {PARTS[i][1]}
  </h2>
);
const TextLink = ({ file, children }: { file: string; children: React.ReactNode }) => <a href={REPO + file} className={TEXT_LINK}>{children}</a>;

/** The public evidence page. Every number comes from src/learn/research.ts and is checked against the saved answers by tests/research.mjs. */
export default function Research() {
  return (
    <LearnFrame title="How we test Phi" lead="Phi helps students find mistakes in scientific code. Here is how it works, how we tested it, and where it fails. All test programs were written by AI. No student has been measured yet.">
      <nav aria-label="On this page">
        <ol className="flex flex-wrap gap-x-6">
          {PARTS.map(([id, name], i) => (
            <li key={id}><a href={`#${id}`} className={TEXT_LINK}>{i + 1}. {name}</a></li>
          ))}
        </ol>
      </nav>

      <Head i={0} />
      <HowPhi />
      <p className="mt-2"><Link href="/phi-investigates" className={TEXT_LINK}>Try it with three wrong programs</Link></p>

      <Head i={1} />
      <p className="max-w-3xl text-lg">Test 1: 114 programs, frozen before the first score. 89 have one of eight kinds of mistake, 12 have a mistake that fits no kind, and 13 are right. We asked each approach: which kind is it?</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[40rem] max-w-4xl text-left text-base" data-testid="research-seven">
          <thead>
            <tr className="border-b border-line">
              <th className={CELL}>Approach</th><th className={CELL}>Right, of 89</th><th className={CELL}>Named a wrong cause</th><th className={CELL}>Right programs accused, of 13</th>
            </tr>
          </thead>
          <tbody>
            {SEVEN.map(({ key, name, what, right, wrong, accused }) => (
              <tr key={key} className="border-b border-line/50">
                <td className={CELL}><strong>{name}</strong><span className="block text-muted">{what}</span></td>
                <td className={CELL}>
                  {right} ({Math.round((100 * right) / 89)}%)
                  <span className="mt-1 block h-2 w-32 rounded bg-line/60" aria-hidden="true"><span className="block h-2 rounded bg-action" style={{ width: `${(100 * right) / 89}%` }} /></span>
                </td>
                <td className={CELL}>
                  {wrong}
                  <span className="mt-1 block h-2 w-32 rounded bg-line/60" aria-hidden="true"><span className="block h-2 rounded bg-ink" style={{ width: `${(100 * wrong) / 89}%` }} /></span>
                </td>
                <td className={CELL}>{accused}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 max-w-3xl text-base text-muted">A wrong cause is also counted when the program fits no kind, or is right.</p>

      <Head i={2} />
      <div className="max-w-3xl space-y-4 text-lg leading-relaxed" data-testid="research-rejected">
        <p>Rules with Gemma had the most right answers: 72 of 89. They also named a wrong cause 24 times, almost twice as often as the rules alone. On the 89 mistakes they never said “I do not know”.</p>
        <p>A student cannot see which answers are the wrong ones. Somebody who is told a wrong reason looks for it in the wrong line. So we chose fewer wrong reasons over a higher score.</p>
        <p>Then we built the search above, wrote down five pass marks, and tested it on new programs. Each test was scored once.</p>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[44rem] max-w-4xl text-left text-base" data-testid="research-tests">
          <thead>
            <tr className="border-b border-line">
              <th className={CELL}>New programs</th><th className={CELL}>Approach</th><th className={CELL}>Right, one mistake</th><th className={CELL}>Asked a fitting question</th><th className={CELL}>Pointed at a wrong cause</th><th className={CELL}>Right programs accused</th>
            </tr>
          </thead>
          <tbody>
            {TESTS.flatMap((t) => ([["Older rules", t.rules], ["Search", t.search]] as const).map(([way, x], i) => (
              <tr key={t.name + way} className={i ? "border-b border-line" : ""}>
                <td className={CELL}>{i === 0 && <><strong>{t.name}</strong>, {t.programs}<span className="block text-muted">{t.who}</span></>}</td>
                <td className={CELL}>{way}</td>
                {x ? <><td className={CELL}>{x.right} of {t.one}</td><td className={CELL}>{x.asked}</td><td className={CELL}>{x.wrong}</td><td className={CELL}>{x.accused} of {t.valid}</td></> : <td className={CELL} colSpan={4}>Pending</td>}
              </tr>
            )))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 max-w-3xl space-y-4 text-lg leading-relaxed">
        <p>The search is much better on test 2 and finds less on test 3. On both it misleads less. It missed one pass mark on test 2 and two on test 3. That is why Phi asks and does not tell you what your mistake is.</p>
        <p data-testid="research-test4"><strong>Test 4</strong>, {TEST4.programs} new programs, came after a repair. It counts where each way points, and a question with the true kind in it counts as right. The search pointed at the mistake in {TEST4.search.right} of {TEST4.mistakes}, the older rules in {TEST4.rules.right}. That is too close to call better. It pointed at something wrong {TEST4.search.wrong} times, the rules {TEST4.rules.wrong} times, and that difference is clear. Neither accused one of the {TEST4.valid} right programs.</p>
        <p>We also trained fifteen small models on numbers from the code and the run. The ones that answered most were wrong most. None is used here.</p>
      </div>

      <Head i={3} />
      <ul className="grid gap-4 lg:grid-cols-3" data-testid="research-failures">
        {FAILURES.map(({ title, code, said, truth }) => (
          <li key={title} className="rounded-lg bg-surface/85 p-5">
            <h3 className="text-xl font-semibold">{title}</h3>
            <pre className="mt-2 whitespace-pre-wrap break-words rounded bg-paper p-3 font-mono text-sm">{code}</pre>
            <p className="mt-2 text-base">{said}</p>
            <p className="mt-1 text-base">{truth}</p>
          </li>
        ))}
      </ul>
      <ul className="ml-6 mt-5 max-w-3xl list-disc space-y-1 text-lg">
        <li>On test 3 it had nothing to say about 14 of 34 mistakes, mostly wrong constant numbers and special cases.</li>
        <li>It works for problems with an equation, not for lists, networks or maps.</li>
        <li>The assistant that built it also labelled the programs. No second person has checked the labels.</li>
        <li>After the repair, on test 4, it still had nothing to say about {TEST4.silent} of {TEST4.mistakes} mistakes.</li>
        <li>These three examples come from test 3. The search was changed afterwards.</li>
      </ul>

      <Head i={4} />
      <div className="max-w-4xl space-y-4 text-lg">
        <p>Every program, answer and miss is in the repository. The first command works out each number on this page again.</p>
        <ul className="space-y-2" data-testid="research-commands">
          {COMMANDS.map((c) => <li key={c}><code className="block overflow-x-auto whitespace-nowrap rounded bg-paper p-3 font-mono text-sm">{c}</code></li>)}
        </ul>
        <p>Each test was frozen before its first score. These fingerprints show that it has not changed since:</p>
        <ul className="space-y-2">
          {PRINTS.map(({ name, file, sha }) => (
            <li key={file}><TextLink file={file}>{name}</TextLink><code className="block break-all font-mono text-sm text-muted">SHA-256 {sha}</code></li>
          ))}
        </ul>
        <ul>
          {([["docs/DETECTIVE_MODEL_CARD.md", "Model card"], ["docs/DETECTIVE_AUDIT.md", "Why the first models failed"], ["tests/detective-eval/v3/PROTOCOL.md", "Pass marks of test 3"], ["docs/PUBLIC_DATASETS.md", "Public datasets we checked and did not use"]] as const).map(([file, name]) => (
            <li key={file}><TextLink file={file}>{name}</TextLink></li>
          ))}
        </ul>
      </div>

      <Head i={5} />
      <p className="max-w-3xl text-lg">Everything above uses programs written by AI. It says nothing about how students get on. Ten volunteers will try PhyCode in two rounds of five. Different people see a changed version in round 2, so the rounds stay separate.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[30rem] max-w-3xl text-left text-base" data-testid="research-people">
          <thead><tr className="border-b border-line"><th className={CELL}>What we record</th><th className={CELL}>Round 1</th><th className={CELL}>Round 2</th></tr></thead>
          <tbody>
            {["People", "Finished an investigation", "Solved the follow-up alone", "Chose to experiment again", "Middle time to the first action", "Needed help"].map((name) => (
              <tr key={name} className="border-b border-line/50"><td className={CELL}>{name}</td><td className={CELL}>Pending</td><td className={CELL}>Pending</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4"><Link href="/ai-evidence" className={TEXT_LINK}>What is AI in PhyCode, and the other tests</Link></p>
    </LearnFrame>
  );
}
