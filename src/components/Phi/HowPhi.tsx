import { useState } from "react";

/** The way of one wrong program through Phi. Each box can be opened; the example is the same program all the way. */
const BOXES: { id: string; name: string; kind: "Physics" | "Rules" | "Search" | "Student"; text: string; example: string }[] = [
  { id: "code", name: "The code runs", kind: "Physics", text: "The program runs in the browser on 14 to 62 cases. Nothing is sent away.", example: "return 0.5 * m * v answers 5,000 J for a car at 10 m/s." },
  { id: "check", name: "Physics checks it", kind: "Physics", text: "The equation of the problem gives the right answer for every case. This alone decides what is right.", example: "Physics gives 50,000 J." },
  { id: "causes", name: "Possible causes", kind: "Rules", text: "The equation is changed in every way a student might: another power, a lost part, a wrong unit, missing brackets, a swapped input. Numbers in the code add more.", example: "33 possible causes for this program." },
  { id: "choose", name: "The most telling test", kind: "Search", text: "Phi picks the case on which the remaining causes disagree most. This is expected information, a formula, not a trained model. Then it rules out every cause that does not give the student's number.", example: "One test leaves 1 of 33: the speed is used once." },
  { id: "left", name: "What is left?", kind: "Rules", text: "A cause that is left fits the numbers. It is not proof of what the student was thinking. Several causes left, or none, are different answers, and Phi says which one it is.", example: "“This fits your numbers.”" },
  { id: "ask", name: "Phi asks", kind: "Student", text: "The student compares two cases, answers a question, and can always say “None of these”.", example: "Why four times the energy, when the speed only doubled?" },
  { id: "repair", name: "Repair and new question", kind: "Student", text: "The student changes the code. Phi then asks about the same idea in a new situation, and the Journal keeps both.", example: "A spacecraft becomes three times as fast. What happens to the energy?" },
];
export default function HowPhi() {
  const [at, setAt] = useState(0);
  const box = BOXES[at];
  return (
    <div data-testid="research-diagram">
      <ol className="flex flex-col gap-2 lg:flex-row lg:items-stretch" aria-label="The way of a wrong program">
        {BOXES.map(({ id, name, kind }, i) => (
          <li key={id} className="flex flex-col items-center gap-2 lg:flex-1 lg:flex-row">
            <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={`min-h-[64px] w-full rounded border-2 px-3 py-2 text-left lg:h-full ${i === at ? "border-action bg-surface" : "border-line hover:border-link"}`} data-testid={`research-box-${id}`}>
              <span className="block text-sm text-muted">{kind}</span>
              <span className="block font-semibold leading-snug">{name}</span>
            </button>
            {i < BOXES.length - 1 && <span aria-hidden="true" className="rotate-90 text-link lg:rotate-0">→</span>}
          </li>
        ))}
      </ol>
      <div className="mt-4 max-w-3xl border-l-2 border-link pl-4" aria-live="polite" data-testid="research-box-text">
        <p className="text-lg">{box.text}</p>
        <p className="mt-1 text-base text-muted">Example: {box.example}</p>
      </div>
      <p className="mt-3 max-w-3xl text-base">Between “most telling test” and “what is left” Phi goes round until no further test helps. On 182 wrong programs that took 1.2 tests on average. A random order needed 1.7.</p>
    </div>
  );
}
