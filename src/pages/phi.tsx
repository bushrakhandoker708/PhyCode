import Link from "next/link";
import React, { useEffect, useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import LearnFrame, { PANEL, TEXT_LINK } from "@/components/Learn/LearnFrame";
import PhiAvatar from "@/components/Phi/PhiAvatar";
import { LANGUAGES, DEPTHS } from "@/components/Phi/PhiPanel";
import { usePhiState, useQuill, type Settings } from "@/components/Phi/PhiProvider";
import { LOOKS } from "@/phi/quill";
import { conceptById } from "@/learn/concepts";
import { useLearn } from "@/learn/store";
import { lessonById, LESSONS, NAMES, type Criterion } from "@/phi/teach";

const SIZES: { id: Settings["size"]; name: string; about: string }[] = [
  { id: "full", name: "Round button", about: "In the corner of every page" },
  { id: "small", name: "Small tab", about: "A narrow Φ at the edge of the page" },
  { id: "hidden", name: "Hidden", about: "Open Phi with “Ask Phi” at the bottom of a page, or with Alt+Shift+P" },
];
const HELP = ["Alone", "One observation", "A guiding question", "The idea explained", "A last hint", "The whole line"];
const ROW = "flex min-h-[44px] cursor-pointer items-start gap-3 py-2";
const BOX = "mt-0.5 h-5 w-5 shrink-0 accent-link";

const Remove: React.FC<{ name: string; onClick: () => void }> = ({ name, onClick }) => (
  <button type="button" onClick={onClick} className="min-h-[44px] shrink-0 px-2 text-sm text-danger underline underline-offset-4" aria-label={`Delete: ${name}`}>
    Delete
  </button>
);

/** What Phi is, what it keeps, and how to change or delete it. */
export default function PhiPage() {
  const { ready, settings, change, talk, old, forget, ask, open, usage } = usePhiState();
  const quill = useQuill();
  const talks = old.length + (talk.length ? 1 : 0);
  const { data, forgetMistake, forgetTaught } = useLearn();
  const [sure, setSure] = useState<"talk" | "all" | null>(null);
  useEffect(() => setSure(null), [talk.length]);
  const forgetAll = () => {
    data?.mistakes.forEach(({ id }) => forgetMistake(id));
    data?.taught.forEach(({ lesson }) => forgetTaught(lesson));
    forget();
    setSure(null);
  };
  const answers = data?.answers ?? [];
  const firsts = answers.filter(({ first }) => first);
  const helped = answers.filter((answer) => answer.helped);
  const share = (list: typeof answers) => (list.length ? `${list.filter(({ right }) => right).length} of ${list.length} right` : "None yet");

  return (
    <LearnFrame
      title="Phi"
      lead="Learn with AI. Challenge AI. Teach AI. Phi looks at what is on your page: the equation, your code, its test. It helps you find the reason yourself."
      aside={
        <div className="flex items-center gap-5">
          <PhiAvatar mood="explaining" className="h-28 w-28" />
          <button type="button" onClick={open} className={primaryAction}>Talk to Phi</button>
        </div>
      }
    >
      {ready && data && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="space-y-6">
          <section className={PANEL}>
            <h2 className="text-3xl">Teach Phi</h2>
            <p className="mt-2">Phi has some wrong ideas, on purpose. Explain why they are wrong. You see what was clear and what was missing.</p>
            <ul className="mt-3">
              {LESSONS.map(({ id, title }) => {
                const done = data.taught.find(({ lesson }) => lesson === id);
                return (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-x-4 border-t border-line">
                    <button type="button" onClick={() => ask({ intent: "teach", arg: id }, title.en)} className={TEXT_LINK}>{title.en}</button>
                    {done && <span className="text-sm text-muted">{done.clear.length} of {done.clear.length + done.missing.length} points clear</span>}
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={PANEL}>
            <h2 className="text-3xl">Where the answers come from</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              <li>Written lessons, fixed rules and PhyCode’s physics engine. They run in your browser, have no limit, and are not an AI.</li>
              <li>
                {usage?.ready ? `An AI model (${usage.model}). You have ${usage.left} of ${usage.role === "guest" ? 5 : 30} left today, at most ${usage.role === "guest" ? 2 : 6} in a minute. New ones come at ${new Date(usage.resetAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.` : "An AI model can be connected for questions that the lessons do not cover. It is not connected now."}
              </li>
              <li>If the AI and the physics engine disagree, the engine is right, and you are told.</li>
              <li>
                The AI gets your question, its topic, matching PhyCode texts, and the equation, code or text you see in the list on top of the panel. It never gets your name, email, notes or history.{usage?.ready && (usage.local ? " This AI runs on PhyCode’s own computer, so nothing goes to another company." : " Those go to the company that runs the AI.")}
              </li>
            </ul>
            <p className="mt-4">Phi does not submit answers, delete anything or change your account. When it opens a page, you press the button.</p>
          </section>
          </div>
          <div className="space-y-6">
          <section className={PANEL}>
            <h2 className="text-3xl">Settings</h2>
            <fieldset className="mt-4">
              <legend className="font-semibold">Language</legend>
              {LANGUAGES.map(({ id, name, about }) => (
                <label key={id} className={ROW}>
                  <input type="radio" name="language" className={BOX} checked={settings.language === id} onChange={() => change({ language: id })} />
                  <span>{name} {about && <span className="block text-sm text-muted">{about}</span>}</span>
                </label>
              ))}
              <p className="text-sm text-muted">The বাংলা text was not checked by a teacher yet. Equations, code and units stay the same. Some lesson text exists only in English.</p>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="font-semibold">How deep Phi answers</legend>
              {DEPTHS.map(({ id, name, about }) => (
                <label key={id} className={ROW}>
                  <input type="radio" name="depth" className={BOX} checked={settings.depth === id} onChange={() => change({ depth: id })} />
                  <span>{name} <span className="block text-sm text-muted">{about}</span></span>
                </label>
              ))}
            </fieldset>
            <fieldset className="mt-5">
              <legend className="font-semibold">Where Phi is</legend>
              {SIZES.map(({ id, name, about }) => (
                <label key={id} className={ROW}>
                  <input type="radio" name="size" className={BOX} checked={settings.size === id} onChange={() => change({ size: id })} />
                  <span>
                    {name} <span className="block text-sm text-muted">{about}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {quill.on && (
              <fieldset className="mt-5" data-testid="phi-look-settings">
                <legend className="font-semibold">Phi&apos;s picture</legend>
                {LOOKS.map(({ id, name }) => (
                  <label key={id} className={ROW}>
                    <input type="radio" name="look" className={BOX} checked={settings.look === id} onChange={() => quill.set(id)} />
                    <span>
                      {name}{" "}
                      <span className="block text-sm text-muted">{id === "bird" ? "Quill, a small bird, shows what Phi is doing" : id === "still" ? "The picture never moves, and Phi does not speak first" : "No picture at all, only words"}</span>
                    </span>
                  </label>
                ))}
                <p className="text-sm text-muted">The picture never appears while you answer a test question. It changes nothing in what Phi says or checks.</p>
              </fieldset>
            )}
            <label className={`${ROW} mt-4`}>
              <input type="checkbox" className={BOX} checked={settings.speaksFirst} onChange={() => change({ speaksFirst: !settings.speaksFirst })} />
              <span>
                Phi may speak first <span className="block text-sm text-muted">Only after a failed test of your code, once for each mistake</span>
              </span>
            </label>
            {usage?.ready && (
              <label className={ROW}>
                <input type="checkbox" className={BOX} checked={settings.askAi} onChange={() => change({ askAi: !settings.askAi })} />
                <span>
                  Ask the AI by itself <span className="block text-sm text-muted">When the lessons have no answer. Each time uses one of your {usage.role === "guest" ? 5 : 30} for today</span>
                </span>
              </label>
            )}
            <label className={ROW}>
              <input type="checkbox" className={BOX} checked={settings.personal} onChange={() => change({ personal: !settings.personal })} />
              <span>
                Phi may use my learning record <span className="block text-sm text-muted">For “What should I study?” and to remember what you taught it</span>
              </span>
            </label>
          </section>
          <section className={PANEL} data-private>
            <h2 className="text-3xl">Alone and with help</h2>
            <dl className="mt-3">
              {[
                ["New questions, first try, alone", share(firsts)],
                ["Questions after a hint", share(helped)],
                ["Mistakes repaired", `${data.mistakes.filter(({ repaired }) => repaired).length} of ${data.mistakes.length}`],
              ].map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 border-t border-line py-2.5">
                  <dt>{name}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-sm text-muted">These are counts, not marks. A few questions do not show how good you are.</p>
          </section>
          </div>
          <section className={`${PANEL} lg:col-span-2`} data-private data-testid="phi-memory">
            <h2 className="text-3xl">What is kept</h2>
            <p className="mt-2">All of this is in this browser only, under your own account. Nobody else sees it, and PhyCode’s server does not have it.</p>
            <div className="mt-4 grid grid-cols-1 gap-8 md:grid-cols-2">
              <div>
                <h3 className="text-2xl">Your mistakes</h3>
                {data.mistakes.length === 0 && <p className="mt-2 text-muted">None yet.</p>}
                <ul className="mt-2">
                  {data.mistakes.slice(0, 8).map(({ id, title, concept, help }) => (
                    <li key={id} className="flex items-center justify-between gap-4 border-t border-line py-1">
                      <span>
                        {title} <span className="block text-sm text-muted">{conceptById(concept).name}. Most help: {HELP[help ?? 0].toLowerCase()}</span>
                      </span>
                      <Remove name={title} onClick={() => forgetMistake(id)} />
                    </li>
                  ))}
                </ul>
                <Link href="/review#mistakes" className={TEXT_LINK}>Correct or repair them in Review</Link>
              </div>
              <div>
                <h3 className="text-2xl">What you taught Phi</h3>
                {data.taught.length === 0 && <p className="mt-2 text-muted">Nothing yet.</p>}
                <ul className="mt-2">
                  {data.taught.map(({ lesson: id, clear, missing, day }) => {
                    const lesson = lessonById(id);
                    if (!lesson) return null;
                    const names = (ids: string[]) => ids.map((item) => NAMES[item as Criterion["id"]]?.en.toLowerCase()).filter(Boolean).join(", ");
                    return (
                      <li key={id} className="flex items-center justify-between gap-4 border-t border-line py-1">
                        <span>
                          {lesson.title.en} <span className="block text-sm text-muted">{day}. Clear: {names(clear) || "nothing yet"}.{missing.length > 0 && ` Missing: ${names(missing)}.`}</span>
                        </span>
                        <Remove name={lesson.title.en} onClick={() => forgetTaught(id)} />
                      </li>
                    );
                  })}
                </ul>
                <h3 className="mt-6 text-2xl">Your talks</h3>
                <p className="mt-2 text-muted">{talks ? `${talks} ${talks === 1 ? "talk" : "talks"}. They go away when you close this tab or log out.` : "Empty."}</p>
                {talks > 0 && (
                  <button type="button" className={`${secondaryAction} mt-3`} onClick={() => (sure === "talk" ? (forget(), setSure(null)) : setSure("talk"))}>
                    {sure === "talk" ? "Yes, delete the talks" : "Delete the talks"}
                  </button>
                )}
              </div>
            </div>
            {(talks > 0 || data.mistakes.length > 0 || data.taught.length > 0) && (
              <div className="mt-6 border-t border-line pt-4">
                <button type="button" className={secondaryAction} onClick={() => (sure === "all" ? forgetAll() : setSure("all"))}>
                  {sure === "all" ? "Yes, delete all three lists" : "Delete everything Phi remembers"}
                </button>
                <p className="mt-2 text-sm text-muted">Mistakes, what you taught Phi, and the talks. Your notes, cards, answers and chapters stay.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </LearnFrame>
  );
}
