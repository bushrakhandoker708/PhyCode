import CodeMirror from "@uiw/react-codemirror";
import { python } from "@codemirror/lang-python";
import { EditorView } from "@codemirror/view";
import React from "react";
import { editorTheme } from "@/components/Workspace/Playground/editorTheme";

const EXTENSIONS = [python(), EditorView.lineWrapping, EditorView.contentAttributes.of({ "aria-label": "Your Python function" })];
/** The place where the learner writes Python. */
const Editor: React.FC<{ value: string; onChange: (text: string) => void }> = ({ value, onChange }) => (
  <div className="overflow-hidden rounded text-base sm:text-lg" data-testid="editor">
    <CodeMirror value={value} onChange={onChange} theme={editorTheme} extensions={EXTENSIONS} basicSetup={{ foldGutter: false, highlightActiveLine: false }} />
  </div>
);
export default Editor;

/** A program that is only shown. The lines that run now stand out, and a wrong one can be marked. */
export const Lines: React.FC<{ text: string; at?: number[]; bad?: number }> = ({ text, at = [], bad }) => (
  <pre className="overflow-x-auto rounded bg-[#17170f] py-2 font-mono text-base leading-7 sm:text-lg sm:leading-8" data-testid="seek-code">
    {text.trimEnd().split("\n").map((line, i) => (
      <span key={i} className={`block border-l-4 px-3 ${bad === i + 1 ? "border-[#d9684a] bg-[#d9684a]/20" : at.includes(i + 1) ? "border-action bg-action/25" : `border-transparent ${at.length ? "text-muted" : ""}`}`}>{line || " "}</span>
    ))}
  </pre>
);
