import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import React, { useState } from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";
import { pythonFor, valueOf, envOf, type Equation } from "@/learn/equations";
import { show, type Env } from "@/learn/expr";
import { runPython } from "@/learn/python";

const EXTENSIONS = [python()];
const close = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b));

/** The student's function answers for the settings on the screen, and the world shows if the answer is true. */
const CodePanel: React.FC<{ equation: Equation; values: Env; say: string; source: string | null; onSource: (text: string) => void; onAnswer: (value: number | null) => void }> = ({ equation, values, say, source, onSource, onAnswer }) => {
  const text = source ?? pythonFor(equation, "0");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const run = async () => {
    setBusy(true);
    setNote(null);
    const now = equation.vars.map(({ id }) => values[id]);
    const points = [now, ...equation.points];
    const answer = await runPython(text, equation.fn, points);
    setBusy(false);
    if ("error" in answer) {
      onAnswer(null);
      return setNote({ tone: "bad", text: `${answer.line ? `Line ${answer.line}: ` : ""}${answer.error}` });
    }
    const wrong = points.findIndex((point, i) => !close(answer.values[i], valueOf(equation, envOf(equation, point))));
    onAnswer(Number.isFinite(answer.values[0]) ? answer.values[0] : null);
    if (wrong < 0) setNote({ tone: "good", text: `Right for these settings and for ${equation.points.length} others.` });
    else setNote({ tone: "bad", text: `With ${equation.vars.map(({ symbol }, i) => `${symbol} = ${show(points[wrong][i])}`).join(", ")} your code gives ${show(answer.values[wrong])} ${equation.unit}. ${wrong ? "That is not what happens." : "Watch where it really ends."}` });
  };
  return (
    <div className="space-y-3">
      <p>{say}</p>
      <div className="overflow-hidden rounded text-base">
        <CodeMirror value={text} onChange={onSource} theme={editorTheme} extensions={EXTENSIONS} basicSetup={{ foldGutter: false, highlightActiveLine: false }} aria-label="Your Python function" minHeight="7rem" />
      </div>
      <p className="text-sm text-muted">sin(), cos(), sqrt() and radians() are ready to use.</p>
      <button type="button" onClick={run} disabled={busy} className={primaryAction}>
        {busy ? "Running…" : "Run my code"}
      </button>
      <p role="status" className={note?.tone === "good" ? "text-success" : "text-danger"} data-testid="code-note">{note?.text}</p>
    </div>
  );
};
export default CodePanel;
