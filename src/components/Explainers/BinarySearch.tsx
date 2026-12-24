import React, { useState } from "react";
import Frame, { Slide, type ExplainerProps } from "./Frame";
import { middle, mostOpened, stillPossible } from "./ideas";

const COUNT = 16;
/** Sixteen launch speeds. Slow ones fall back, fast ones escape, and nothing is known until a box is opened. */
const Boxes: React.FC<{ first: number; opened: number[]; open: (i: number) => void; only?: number; shade: boolean }> = ({ first, opened, open, only, shade }) => {
  const [low, high] = stillPossible(COUNT, first, opened);
  const found = low === high;
  return (
    <div className="grid grid-cols-8 gap-1.5" role="group" aria-label="Launch speeds from slow to fast">
      {Array.from({ length: COUNT }, (_, i) => {
        const isOpen = opened.includes(i);
        const out = shade && (i < low || i > high);
        const answer = found && i === low;
        return (
          <button
            key={i}
            type="button"
            disabled={isOpen || found || (only !== undefined && i !== only)}
            onClick={() => open(i)}
            data-testid={`explain-box-${i}`}
            aria-label={`Speed ${i + 1}${isOpen ? (i >= first ? ", escapes" : ", falls back") : out ? ", not needed" : ", closed"}${answer ? ", the slowest that escapes" : ""}`}
            className={`flex min-h-[64px] flex-col items-center justify-center rounded border-2 text-lg transition-all duration-300 ${answer ? "border-success bg-success/25" : isOpen ? (i >= first ? "border-action bg-action/25" : "border-line bg-surface") : out ? "border-transparent bg-surface/40 opacity-30" : i === only ? "border-action bg-surface motion-safe:animate-pulse" : "border-line bg-surface hover:border-action"}`}
          >
            <span className="tabular-nums">{i + 1}</span>
            <span className="text-xl leading-none" aria-hidden>{isOpen ? (i >= first ? "↑" : "↩") : " "}</span>
          </button>
        );
      })}
    </div>
  );
};
const again = "mt-3 min-h-[44px] text-lg text-link underline underline-offset-4";
const Legend = () => <p className="mt-3 text-base text-muted">↩ falls back. ↑ escapes. Slow speeds are on the left, fast ones on the right.</p>;

const Free = () => {
  const [first, setFirst] = useState(10);
  const [opened, setOpened] = useState<number[]>([]);
  const [low, high] = stillPossible(COUNT, first, opened);
  return (
    <>
      <Boxes first={first} opened={opened} open={(i) => setOpened([...opened, i])} shade />
      <Legend />
      <p className="mt-2 text-lg" role="status" data-testid="explain-told">
        {low === high ? `Found: speed ${low + 1}, after ${opened.length} launch${opened.length === 1 ? "" : "es"}.` : opened.length ? `One launch can rule out many boxes at once. ${high - low + 1} are left.` : "Open any box to launch a rocket at that speed."}
      </p>
      {opened.length > 0 && <button type="button" className={again} onClick={() => (setOpened([]), setFirst(1 + ((first * 7 + 3) % 14)))}>Close the boxes and hide a new answer</button>}
    </>
  );
};
const Halves = () => {
  const [first, setFirst] = useState(5);
  const [opened, setOpened] = useState<number[]>([]);
  const [low, high] = stillPossible(COUNT, first, opened);
  const left = [COUNT, ...opened.map((_, k) => stillPossible(COUNT, first, opened.slice(0, k + 1))).map(([a, b]) => b - a + 1)];
  return (
    <>
      <Boxes first={first} opened={opened} open={(i) => setOpened([...opened, i])} only={low === high ? undefined : middle(low, high)} shade />
      <Legend />
      <p className="mt-2 text-lg" role="status" data-testid="explain-told">Boxes left: <strong className="tabular-nums">{left.join(" → ")}</strong>{low === high && `. Found speed ${low + 1} in ${opened.length} launches.`}</p>
      {low === high && <button type="button" className={again} onClick={() => (setOpened([]), setFirst(1 + ((first * 5 + 2) % 14)))}>Again, with another answer</button>}
    </>
  );
};
const Grow = () => {
  const [power, setPower] = useState(4);
  const count = 2 ** power;
  return (
    <>
      <Slide label="Boxes" id="boxes" value={power} show={count.toLocaleString("en-US")} min={4} max={20} onChange={setPower} />
      <dl className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="rounded border border-line p-4"><dt className="text-lg">One after another, at worst</dt><dd className="text-3xl tabular-nums">{(count - 1).toLocaleString("en-US")}</dd></div>
        <div className="rounded border-2 border-action p-4"><dt className="text-lg">Always the middle, at worst</dt><dd className="text-3xl tabular-nums text-link" data-testid="explain-most">{mostOpened(count)}</dd></div>
      </dl>
    </>
  );
};

const BinarySearch: React.FC<ExplainerProps> = ({ onDone }) => (
  <Frame
    id="binary-search"
    onDone={onDone}
    steps={[
      { say: "Find the slowest rocket that escapes. If one speed escapes, every faster one does too.", view: <Free /> },
      { say: "Now open the middle box each time. Whatever it shows, half of the boxes are out.", view: <Halves /> },
      { say: "Double the number of boxes. How many more launches does the middle way need?", view: <Grow /> },
    ]}
  />
);
export default BinarySearch;
