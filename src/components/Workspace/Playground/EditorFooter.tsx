import React, { useState } from "react";
import { BsChevronDown, BsChevronUp } from "react-icons/bs";
import type { CaseReport, TestCase, Verdict } from "@/lib/judge0";

export interface RunReport extends CaseReport {
  label: string;
  test: TestCase | null;
}

export interface RunState {
  busy: "run" | "submit" | null;
  progress: string;
  error: string | null;
  reports: RunReport[];
  summary: string | null;
}

type EditorFooterProps = { state: RunState; onRun: () => void; onSubmit: () => void };

const VERDICT: Record<Verdict, [string, string]> = {
  passed: ["Passed", "text-success"],
  wrong: ["Wrong answer", "text-danger"],
  compile: ["Compile error", "text-danger"],
  runtime: ["Runtime error", "text-danger"],
  "time-limit": ["Time limit exceeded", "text-goldenAmber"],
  ran: ["Finished", "text-success"],
};

const Output: React.FC<{ label: string; text?: string | null }> = ({ label, text }) =>
  text?.trim() ? (
    <div>
      <p className="mb-1 text-sm text-muted">{label}</p>
      <pre tabIndex={0} className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-charcoalBlack p-3 text-sm">
        {text}
      </pre>
    </div>
  ) : null;

const EditorFooter: React.FC<EditorFooterProps> = ({ state, onRun, onSubmit }) => {
  const [open, setOpen] = useState(false);
  const { busy, progress, error, reports, summary } = state;
  const start = (action: () => void) => () => {
    setOpen(true);
    action();
  };
  const button = "min-h-[44px] rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="shrink-0 border-t border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="console-output" className={`${button} flex items-center gap-2 border border-line bg-elevated text-softSilver hover:text-accent`}>
          Console
          {open ? <BsChevronDown aria-hidden="true" /> : <BsChevronUp aria-hidden="true" />}
        </button>
        <div className="flex items-center gap-3">
          <button type="button" onClick={start(onRun)} disabled={busy !== null} className={`${button} border border-line bg-elevated text-softSilver hover:text-accent`}>
            {busy === "run" ? "Running…" : "Run"}
          </button>
          <button type="button" onClick={start(onSubmit)} disabled={busy !== null} className={`${button} bg-goldenAmber text-charcoalBlack hover:bg-softOrange`}>
            {busy === "submit" ? "Checking…" : "Submit"}
          </button>
        </div>
      </div>

      {open && (
        <div id="console-output" className="max-h-72 space-y-4 overflow-y-auto border-t border-line p-4">
          <div role="status" data-testid="run-status">
            {busy && <p>{progress}</p>}
            {!busy && summary && <p className="font-semibold">{summary}</p>}
            {!busy && !summary && !error && reports.length === 0 && <p className="text-muted">Run checks the selected case. Submit checks every case.</p>}
          </div>
          {error && (
            <p role="alert" data-testid="run-error" className="rounded-lg border border-danger/50 bg-danger/10 p-3 text-danger">
              {error}
            </p>
          )}
          {reports.map((report) => (
            <section key={report.label} className="space-y-3 rounded-lg border border-line p-3" data-testid="run-report">
              <p className="font-semibold">
                {report.label}: <span className={VERDICT[report.verdict][1]}>{VERDICT[report.verdict][0]}</span>
                {report.result.time && (
                  <span className="ml-3 text-sm font-normal text-muted">
                    {report.result.time} s{report.result.memory ? `, ${report.result.memory} KB` : ""}
                  </span>
                )}
              </p>
              {report.verdict === "wrong" && (
                <>
                  <Output label="Input" text={report.test?.inputText} />
                  <Output label="Expected output" text={report.test?.outputText} />
                  {!report.result.stdout?.trim() && <p className="text-muted">Your program printed nothing.</p>}
                </>
              )}
              <Output label="Your output" text={report.result.stdout} />
              <Output label="Compiler message" text={report.result.compile_output} />
              <Output label="Error output" text={report.result.stderr || (report.verdict === "runtime" ? report.result.message : null)} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default EditorFooter;
