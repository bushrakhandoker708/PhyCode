import { useRouter } from "next/router";
import React, { useEffect, useState } from "react";
import Debugger from "@/components/Learn/Debugger";
import LearnFrame from "@/components/Learn/LearnFrame";
import { EQUATIONS, equationById, pythonFor } from "@/learn/equations";
import { useLearn } from "@/learn/store";

/** Broken code to try, when the student has none at hand. */
const BROKEN: Record<string, string> = {
  gravity: "1 / r*r", "orbital-speed": "G * M / r", velocity: "(u + a) * t", displacement: "u*t + 0.5*a*t^2", "second-law": "F * m",
  "kinetic-energy": "1 / 2 * (m * v)**2", momentum: "m * v**2", projectile: "v**2 * sin(2 * angle) / g", pressure: "rho * g * h / 100", buoyancy: "600 * g * V",
};

export default function DebugPage() {
  const router = useRouter();
  const learn = useLearn();
  const { visit } = learn;
  const equation = equationById(String(router.query.model ?? "")) ?? EQUATIONS[0];
  const [example, setExample] = useState(false);
  // The draft is in the browser, so the server draws the page without the editor.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(router.isReady), [router.isReady]);
  useEffect(() => setExample(false), [equation]);
  useEffect(() => {
    if (router.isReady) visit({ href: `/practice/debug?model=${equation.id}`, title: `Python for: ${equation.title}`, detail: "Checking code" });
  }, [equation, router.isReady, visit]);
  const start = example ? pythonFor(equation, BROKEN[equation.id]) : `${pythonFor(equation, "")}`;
  return (
    <LearnFrame title="Why is my code wrong?" lead="Choose what your code should calculate. Then paste your function and test it." path={[{ name: "Challenges", href: "/practice" }]}>
      <div className="mb-6 flex flex-wrap items-end gap-x-6 gap-y-3">
        <label className="w-full max-w-xs text-muted">
          My code calculates
          <select value={equation.id} onChange={(event) => router.replace(`/practice/debug?model=${event.target.value}`, undefined, { shallow: true, scroll: false })} className="mt-1 block min-h-[48px] w-full rounded border border-[#8D824F] bg-surface px-4 text-lg text-ink">
            {EQUATIONS.map(({ id, title }) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => setExample(!example)} className="min-h-[48px] font-semibold text-link underline underline-offset-4">
          {example ? "Use my own code" : "I have no code. Show me a broken example"}
        </button>
      </div>
      {ready && <Debugger key={`${equation.id}${example}`} equation={equation} start={start} learn={learn} place={`debug:${equation.id}${example ? ":example" : ""}`} />}
    </LearnFrame>
  );
}
