import Link from "next/link";
import React from "react";

const INTENTS = [
  { title: "I want to learn a concept", text: "Short chapters with experiments. About 25 minutes each.", href: "/learn" },
  { title: "I have an equation I don't understand", text: "Move its numbers, see the picture, read the Python.", href: "/experiment" },
  { title: "My code gives the wrong result", text: "Find the exact mistake and repair it.", href: "/practice/debug" },
  { title: "I want to test an AI answer", text: "Run experiments and decide for yourself.", href: "/experiment/claims/inverse-square" },
  { title: "I'm preparing for an exam", text: "A revision session for 5, 15 or 30 minutes.", href: "/review#session" },
];

/** The first question PhyCode asks. Each answer opens something that works, without an account. */
const IntentPicker: React.FC<{ className?: string; inline?: boolean }> = ({ className = "", inline = false }) =>
  inline ? (
    <ul className={`flex flex-wrap gap-x-6 gap-y-1 text-lg ${className}`} data-testid="intents">
      {INTENTS.map(({ title, href }) => (
        <li key={href}>
          <Link href={href} className="inline-flex min-h-[44px] items-center underline decoration-line underline-offset-8 hover:text-link hover:decoration-action">
            {title.replace(/^I want to |^I have |^I'm /, (m) => (m === "I have " ? "I have " : "")).replace(/^./, (c) => c.toUpperCase())}
          </Link>
        </li>
      ))}
    </ul>
  ) : (
  <ul className={`grid gap-3 ${className}`} data-testid="intents">
    {INTENTS.map(({ title, text, href }) => (
      <li key={href} className="grid">
        <Link href={href} className="group flex items-center gap-4 rounded-lg border border-transparent bg-surface/85 p-5 transition-colors hover:border-action hover:bg-elevated">
          <span className="min-w-0 flex-1">
            <span className="block font-heading text-2xl leading-tight group-hover:text-link">{title}</span>
            <span className="mt-1 block text-muted">{text}</span>
          </span>
          <span aria-hidden="true" className="text-xl text-link">→</span>
        </Link>
      </li>
    ))}
  </ul>
);

export default IntentPicker;
