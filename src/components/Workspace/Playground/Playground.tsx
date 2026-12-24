import React, { useCallback, useEffect, useRef, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { cpp } from "@codemirror/lang-cpp";
import { toast } from "react-toastify";
import { useSetRecoilState } from "recoil";
import { authModalState } from "@/atoms/authModalAtom";
import { useAuth } from "@/components/Auth/AuthProvider";
import useLocalStorage from "@/hooks/useLocalStorage";
import { runCase, validateCode } from "@/lib/judge0";
import { markSolved } from "@/lib/progress";
import { draftKey } from "@/lib/drafts";
import { editorTheme } from "./editorTheme";
import EditorFooter, { type RunReport, type RunState } from "./EditorFooter";
import PreferenceNav from "./PreferenceNav/PreferenceNav";
import type { ISettings, Problem } from "./index";

type PlaygroundProps = {
  problem: Problem;
  onSolved: () => void;
};

const IDLE: RunState = { busy: null, progress: "", error: null, reports: [], summary: null };
const EXTENSIONS = [cpp()];

/** Guest code lives in the tab only, so the next person on a shared computer does not see it. */
const guestKey = (problemId: string) => `code-guest-${problemId}`;

function readCode(storage: Storage, key: string): string | null {
  try {
    const value = JSON.parse(storage.getItem(key) ?? "null");
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

const Playground: React.FC<PlaygroundProps> = ({ problem, onSolved }) => {
  const { user, loading } = useAuth();
  const setAuthModal = useSetRecoilState(authModalState);
  const [activeCase, setActiveCase] = useState(0);
  const [code, setCode] = useState(problem.starterCode);
  const [saveFailed, setSaveFailed] = useState(false);
  const [run, setRun] = useState<RunState>(IDLE);
  const [fontSize] = useLocalStorage("lcc-fontSize", "16px");
  const [settings, setSettings] = useState<ISettings>({ fontSize, settingsModalIsOpen: false, dropdownIsOpen: false, languageId: 54 });
  const job = useRef<AbortController | null>(null);
  const uid = user?.uid;

  useEffect(() => {
    if (loading) return;
    const guest = readCode(sessionStorage, guestKey(problem.id));
    // Code written before signing in is kept, unless this account already has its own.
    setCode((uid ? readCode(localStorage, draftKey(uid, problem.id)) : null) ?? guest ?? problem.starterCode);
  }, [loading, uid, problem.id, problem.starterCode]);

  useEffect(() => {
    setRun(IDLE);
    setActiveCase(0);
    return () => {
      job.current?.abort();
      job.current = null;
    };
  }, [problem.id]);

  const onChange = useCallback(
    (value: string) => {
      setCode(value);
      try {
        if (uid) localStorage.setItem(draftKey(uid, problem.id), JSON.stringify(value));
        else sessionStorage.setItem(guestKey(problem.id), JSON.stringify(value));
        setSaveFailed(false);
      } catch {
        setSaveFailed(true);
      }
    },
    [uid, problem.id]
  );

  const execute = async (mode: "run" | "submit") => {
    if (job.current) return; // A run is active. State would be one render late for a fast double click.
    const problemText = validateCode(code);
    if (problemText) return setRun({ ...IDLE, error: problemText });
    if (!user) {
      setRun({ ...IDLE, error: `This older problem runs your code on a server, so it needs an account. Your code stays here. The problems at /problems run in your browser with no account.` });
      setAuthModal({ isOpen: true, type: "login" });
      return;
    }
    if (mode === "submit" && problem.examples.length === 0)
      return setRun({ ...IDLE, error: "This problem has no test cases yet, so it cannot be checked. You can still run your code." });

    const cases = mode === "submit" ? problem.examples : [problem.examples[activeCase] ?? null];
    const reports: RunReport[] = [];
    const controller = new AbortController();
    job.current = controller;
    try {
      for (let index = 0; index < cases.length; index++) {
        const label = !cases[index] ? "Your program" : `Case ${(mode === "submit" ? index : activeCase) + 1}`;
        setRun({ ...IDLE, busy: mode, progress: `${label}: running your code…`, reports: [...reports] });
        const report = await runCase(code, cases[index], controller.signal);
        reports.push({ ...report, label, test: cases[index] });
        if (report.verdict === "compile") break; // The other cases would fail in the same way.
      }
    } catch (error) {
      if (job.current === controller) job.current = null;
      if (!controller.signal.aborted) setRun({ ...IDLE, reports, error: error instanceof Error ? error.message : "The code runner failed." });
      return;
    }
    if (controller.signal.aborted) return;
    job.current = null;

    const passed = reports.filter((report) => report.verdict === "passed").length;
    if (mode === "run") return setRun({ ...IDLE, reports });
    setRun({ ...IDLE, reports, summary: `${passed} of ${cases.length} cases passed.` });
    if (passed < cases.length || !user) return;
    onSolved();
    try {
      await markSolved(user, problem.id);
      toast.success("All cases passed. Your progress is saved.");
    } catch {
      toast.warn("All cases passed, but we could not save your progress. Submit again to retry.");
    }
  };

  const example = problem.examples[activeCase];
  return (
    <section aria-label="Code editor" className="night flex h-full min-h-0 min-w-0 flex-col bg-surface text-ink">
      <PreferenceNav settings={settings} setSettings={setSettings} />
      {saveFailed && (
        <p role="alert" className="bg-danger/10 px-4 py-2 text-sm text-danger">
          This browser has no space left, so your latest changes are not saved.
        </p>
      )}
      <div className="min-h-[220px] flex-1 overflow-hidden">
        <CodeMirror
          value={code}
          theme={editorTheme}
          onChange={onChange}
          extensions={EXTENSIONS}
          height="100%"
          style={{ fontSize: settings.fontSize, height: "100%" }}
          aria-label="C++ code"
          basicSetup={{ dropCursor: false, allowMultipleSelections: false }}
        />
      </div>

      <div className="max-h-[35%] shrink-0 overflow-y-auto border-t border-line bg-surface p-4">
        <h3 className="mb-2 !font-sans text-sm font-medium">Test cases</h3>
        {problem.examples.length === 0 && <p className="text-sm text-muted">This problem has no test cases yet.</p>}
        <div className="flex flex-wrap gap-2">
          {problem.examples.map((item, index) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={activeCase === index}
              onClick={() => setActiveCase(index)}
              className={`min-h-[36px] rounded-lg border px-3 text-sm font-medium ${activeCase === index ? "border-action bg-action text-onAction" : "border-line bg-elevated text-ink hover:text-link"}`}
            >
              Case {index + 1}
            </button>
          ))}
        </div>
        {example && (
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {[
              ["Input", example.inputText],
              ["Expected output", example.outputText],
            ].map(([name, value]) => (
              <div key={name} className="min-w-0">
                <dt className="mb-1 text-muted">{name}</dt>
                <dd>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-paper p-2">{value}</pre>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <EditorFooter state={run} onRun={() => execute("run")} onSubmit={() => execute("submit")} />
    </section>
  );
};

export default Playground;
