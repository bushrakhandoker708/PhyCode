import React, { useEffect, useMemo, useRef, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import { PANEL } from "@/components/Learn/LearnFrame";
import { advice, check, fairPair, runOf, type Challenge, type Run, type Verdict } from "@/phi/prove";
import { NAMES, type Mark } from "@/phi/teach";
import type { T } from "@/phi/words";
import PhiAvatar from "./PhiAvatar";
import { usePhiContext } from "./PhiProvider";

const MARKS: Record<Mark, { word: string; tone: string }> = {
  yes: { word: "Clear", tone: "text-success" },
  part: { word: "Partly", tone: "text-amber" },
  no: { word: "Not found", tone: "text-muted" },
  unclear: { word: "Unclear", tone: "text-amber" },
};
const nice = (value: number, digits: number) => value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const times = (value: number) => Number(value.toFixed(2)).toString();

/** Phi's claim is wrong on purpose. Test it, explain the mistake, and write it again so that it is true. */
const ProveWrong: React.FC<{ challenge: Challenge; onProved?: () => void }> = ({ challenge, onProved }) => {
  const { inputs, result, vary, lesson } = challenge;
  const [values, setValues] = useState<Record<string, number>>(() => Object.fromEntries(inputs.map(({ id, start }) => [id, start])));
  const [runs, setRuns] = useState<Run[]>([]);
  const [why, setWhy] = useState("");
  const [corrected, setCorrected] = useState("");
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [bn, setBn] = useState(false);
  const [worked, setWorked] = useState(false);
  const answer = useRef<HTMLDivElement>(null);
  const say = (text: T) => (bn && text.bn ? text.bn : text.en);
  const lang = bn ? "bn" : undefined;

  const pair = useMemo(() => fairPair(challenge, runs), [challenge, runs]);
  const tip = advice(challenge, runs);
  const input = (id: string) => inputs.find((item) => item.id === id)!;
  const show = (id: string, value: number) => input(id).options?.[value].name ?? `${value.toLocaleString("en-GB")} ${input(id).unit}`;
  const proved = !!verdict?.proved;
  usePhiContext(useMemo(() => ({ concept: challenge.concept, unsaved: runs.length && !proved ? "Your experiments on this claim are not saved." : undefined }), [challenge, runs.length, proved]));
  useEffect(() => {
    if (verdict) answer.current?.focus();
  }, [verdict]);

  const run = () => {
    const next = runOf(challenge, values);
    if (!runs.some((old) => inputs.every(({ id }) => old.values[id] === next.values[id]))) setRuns([...runs, next].slice(-8));
    setVerdict(null);
  };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const got = check(challenge, runs, why, corrected);
    setVerdict(got);
    if (got.proved) onProved?.();
  };
  const said = pair ? pair.a.result * pair.input : 0;
  const top = pair ? Math.max(said, pair.b.result, pair.a.result) : 1;

  return (
    <div className="space-y-6" data-testid="prove">
      <blockquote className="border-l-4 border-action bg-surface/70 px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-3 font-semibold text-amber" data-testid="prove-label">
            <PhiAvatar className="h-9 w-9 shrink-0" />
            Phi is wrong here on purpose
          </p>
          <button type="button" onClick={() => setBn(!bn)} aria-pressed={bn} className="min-h-[44px] px-2 text-link underline underline-offset-4" lang={bn ? "en" : "bn"}>
            {bn ? "Phi in English" : "ফাই বাংলায়"}
          </button>
        </div>
        <p className="mt-2 font-heading text-3xl leading-tight" lang={lang}>“{say(challenge.claim)}”</p>
        <p className="mt-3 text-muted">Find the mistake with experiments, then explain it.</p>
      </blockquote>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <section className={PANEL} aria-labelledby="prove-test">
          <h2 id="prove-test" className="text-2xl">1. Test the claim</h2>
          <p className="mt-2 text-muted">{challenge.goal}</p>
          <div className="mt-4 space-y-4">
            {inputs.map(({ id, name, unit, min, max, step, options }) => (
              <div key={id}>
                <label htmlFor={`prove-${id}`} className="flex items-baseline justify-between gap-3">
                  <span>{name}</span>
                  {!options && <span className="font-mono">{values[id].toLocaleString("en-GB")} {unit}</span>}
                </label>
                {options ? (
                  <select id={`prove-${id}`} value={values[id]} onChange={(e) => setValues({ ...values, [id]: Number(e.target.value) })} className="mt-2 min-h-[44px] w-full rounded border border-line bg-paper px-3">
                    {options.map((option, i) => <option key={option.id} value={i}>{option.name}</option>)}
                  </select>
                ) : (
                  <input id={`prove-${id}`} type="range" min={min} max={max} step={step} value={values[id]} onChange={(e) => setValues({ ...values, [id]: Number(e.target.value) })} className="h-9 w-full cursor-pointer accent-link" />
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={run} className={`${primaryAction} mt-4`} data-testid="prove-run">Run the experiment</button>
          <p className="mt-3" role="status" data-testid="prove-tip">{tip || "Good: a fair test. Only one thing changed."}</p>
          <details className="mt-3 text-sm text-muted">
            <summary className="min-h-[44px] cursor-pointer py-2">How is this calculated?</summary>
            {challenge.how} It is a simulation, not data from a real instrument.
          </details>
        </section>

        <section className={PANEL} aria-labelledby="prove-compare">
          <h2 id="prove-compare" className="text-2xl">2. Compare</h2>
          {!runs.length && <p className="mt-3 text-muted">Your experiments appear here.</p>}
          {pair && (
            <div className="mt-4 space-y-3" data-testid="prove-pair">
              <p>{input(vary).name}: {show(vary, pair.a.values[vary])} to {show(vary, pair.b.values[vary])}, {times(pair.input)} times as much.</p>
              {[
                { name: `First: ${show(vary, pair.a.values[vary])}`, value: pair.a.result, tone: "bg-line" },
                { name: `Phi says for ${show(vary, pair.b.values[vary])}`, value: said, tone: "bg-danger" },
                { name: `Your experiment, ${show(vary, pair.b.values[vary])}`, value: pair.b.result, tone: "bg-success" },
              ].map(({ name, value, tone }) => (
                <div key={name}>
                  <p className="flex justify-between gap-3 text-base"><span>{name}</span><span className="whitespace-nowrap font-mono">{nice(value, result.digits)} {result.unit}</span></p>
                  <div className="mt-1 h-3 rounded bg-paper" aria-hidden="true"><div className={`h-3 rounded ${tone}`} style={{ width: `${(100 * value) / top}%` }} /></div>
                </div>
              ))}
            </div>
          )}
          {runs.length > 0 && (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left" data-testid="prove-runs">
                <thead className="text-sm text-muted">
                  <tr>
                    {inputs.map(({ id, name }) => <th key={id} className="pb-2 pr-4 font-medium">{name}</th>)}
                    <th className="pb-2 pr-4 font-medium">{result.name}</th>
                    {runs[0].also.map(({ name }) => <th key={name} className="pb-2 pr-4 font-medium">{name}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {runs.map((item) => (
                    <tr key={JSON.stringify(item.values)} className="border-t border-line">
                      {inputs.map(({ id }) => <td key={id} className="py-2 pr-4">{show(id, item.values[id])}</td>)}
                      <td className="whitespace-nowrap py-2 pr-4 font-semibold">{nice(item.result, result.digits)} {result.unit}</td>
                      {item.also.map(({ name, value, unit }) => <td key={name} className="whitespace-nowrap py-2 pr-4">{nice(value, 1)} {unit}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <section className={PANEL} aria-labelledby="prove-explain">
        <h2 id="prove-explain" className="text-2xl">3. Tell Phi why</h2>
        <form onSubmit={submit} className="mt-4 space-y-5">
          <div>
            <label htmlFor="prove-why" className="block">Why is the claim wrong? Use your numbers and the mathematics. English or Bengali.</label>
            <textarea id="prove-why" value={why} onChange={(e) => setWhy(e.target.value)} rows={4} maxLength={1200} className="mt-2 w-full rounded border border-line bg-paper p-3 text-lg" placeholder="In my two runs…" />
          </div>
          <div>
            <label htmlFor="prove-fix" className="block">Write the claim again, so that it is true.</label>
            <textarea id="prove-fix" value={corrected} onChange={(e) => setCorrected(e.target.value)} rows={2} maxLength={400} className="mt-2 w-full rounded border border-line bg-paper p-3 text-lg" />
          </div>
          <button type="submit" className={primaryAction} disabled={!runs.length || !why.trim()} data-testid="prove-submit">Show Phi</button>
        </form>

        {verdict && (
          <div ref={answer} tabIndex={-1} className="mt-6 border-t border-line pt-5 focus:outline-none" data-testid="prove-verdict" data-proved={verdict.proved}>
            <p className="text-xl" role="status" lang={verdict.proved ? undefined : lang}>
              {verdict.proved ? <><strong className="text-success">You proved Phi wrong. </strong>Your experiments and your reason agree.</> : say(verdict.next!)}
            </p>
            {!verdict.unread && (
              <ul className="mt-4 grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {verdict.marks.map(({ id, name, mark, quote }) => (
                  <li key={id}>
                    <span className="font-semibold" lang={lang}>{say(name)}: </span>
                    <span className={MARKS[mark].tone}>{MARKS[mark].word}</span>
                    {quote && <span className="text-muted"> “{quote}”</span>}
                  </li>
                ))}
                <li>
                  <span className="font-semibold">Your new claim: </span>
                  <span className={MARKS[verdict.correction.mark].tone}>{MARKS[verdict.correction.mark].word}</span>
                </li>
                {verdict.numbers.map(({ text, found }, i) => (
                  <li key={i}>
                    <span className="font-semibold">{text}: </span>
                    <span className={found ? "text-success" : "text-amber"}>{found ? "matches your experiment" : "not a result of your experiments"}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-4 text-sm text-muted">Phi looked for {lesson.criteria.length} parts of an explanation with fixed rules, not with a language model. It can miss a good answer.</p>
            {(verdict.proved || worked) ? (
              <div className="mt-4 border-l-4 border-action pl-4" data-testid="prove-worked">
                <p className="font-semibold">A full answer</p>
                <p className="mt-1" lang={lang}>{say(challenge.worked)}</p>
              </div>
            ) : (
              <button type="button" onClick={() => setWorked(true)} className={`${secondaryAction} mt-4`}>Phi missed my point: show a full answer</button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default ProveWrong;
