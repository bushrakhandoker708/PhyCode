import React, { useState } from "react";
import { primaryAction, secondaryAction } from "@/components/Feedback/StatusPanel";
import Dialog from "@/components/Modals/Dialog";
import { downloadMyAnswers, sendFeedback, sendProblem, track, type MissionFeedback } from "@/pilot/store";

const field = "mt-1 block w-full rounded border border-line bg-paper/70 p-3 text-base text-ink placeholder-muted";
const SENT: Record<string, string> = {
  sent: "Thank you. Your answers were sent.",
  kept: "No connection right now. Your answers are kept in this browser and will be sent the next time PhyCode is online.",
  refused: "This site cannot save answers yet. Yours are kept in this browser. Download them and send the file to the person who invited you.",
  off: "This copy of PhyCode has no database, so nothing could be sent. Your answers were not stored.",
};

function Scale({ name, label, value, onChange, allowNone }: { name: string; label: string; value: number; onChange: (n: number) => void; allowNone?: boolean }) {
  return (
    <fieldset className="mt-5">
      <legend className="font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={`inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded border px-3 ${value === n ? "border-action bg-action text-onAction" : "border-line"}`}>
            <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
            {n}
          </label>
        ))}
        {allowNone && (
          <label className={`inline-flex min-h-[44px] cursor-pointer items-center rounded border px-3 ${value === 0 ? "border-action bg-action text-onAction" : "border-line"}`}>
            <input type="radio" name={name} value={0} checked={value === 0} onChange={() => onChange(0)} className="sr-only" />
            Not used
          </label>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">1 is not at all, 5 is very much.</p>
    </fieldset>
  );
}

/** The short questions after a mission. Every question may be skipped, and the report is never held back for it. */
export function MissionFeedbackForm({ mission }: { mission: string }) {
  const [form, setForm] = useState<MissionFeedback>({ mission, ease: -1, simulation: -1, phi: -1, useful: "", confused: "", improve: "", again: "" });
  const [state, setState] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<MissionFeedback>) => setForm((f) => ({ ...f, ...patch }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const result = await sendFeedback({ ...form, ease: Math.max(0, form.ease), simulation: Math.max(0, form.simulation), phi: Math.max(0, form.phi) });
    if (result === "sent" || result === "kept") track("feedback_submitted", mission);
    setState(result);
    setBusy(false);
  };
  if (state === "sent" || state === "kept" || state === "refused")
    return (
      <div role="status" className="rounded border border-line p-4" data-testid="feedback-done">
        <p>{SENT[state]}</p>
        {state === "refused" && (
          <button type="button" className={`${secondaryAction} mt-3`} onClick={downloadMyAnswers}>
            Download my answers
          </button>
        )}
      </div>
    );
  return (
    <form onSubmit={submit} className="rounded border border-line p-5" data-testid="feedback-form" aria-labelledby="feedback-title">
      <h3 id="feedback-title" className="text-2xl">Tell us how it went</h3>
      <p className="mt-1 text-sm text-muted">Optional, about one minute. No name or email. Your code and your talk with Phi are not sent.</p>
      <Scale name="ease" label="How easy was PhyCode to understand?" value={form.ease} onChange={(ease) => set({ ease })} />
      <Scale name="simulation" label="Did the simulation help you understand the algorithm?" value={form.simulation} onChange={(simulation) => set({ simulation })} />
      <Scale name="phi" label="Did Phi help you understand your mistake?" value={form.phi} onChange={(phi) => set({ phi })} allowNone />
      <label className="mt-5 block font-medium">
        Which part was most useful?
        <select className={field} value={form.useful} onChange={(e) => set({ useful: e.target.value })}>
          <option value="">Choose one (optional)</option>
          <option value="simulation">The simulation</option>
          <option value="code">Seeing my code run step by step</option>
          <option value="ai">Phi's guidance</option>
          <option value="science">The physics explanation</option>
          <option value="challenge">The problem I solved alone</option>
          <option value="other">Something else</option>
        </select>
      </label>
      <label className="mt-5 block font-medium">
        Where did you feel confused? <span className="font-normal text-muted">(optional)</span>
        <textarea className={field} rows={3} maxLength={600} value={form.confused} onChange={(e) => set({ confused: e.target.value })} />
      </label>
      <label className="mt-5 block font-medium">
        What should we improve? <span className="font-normal text-muted">(optional)</span>
        <textarea className={field} rows={3} maxLength={600} value={form.improve} onChange={(e) => set({ improve: e.target.value })} />
      </label>
      <fieldset className="mt-5">
        <legend className="font-medium">Would you use PhyCode again?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {["yes", "maybe", "no"].map((again) => (
            <label key={again} className={`inline-flex min-h-[44px] cursor-pointer items-center rounded border px-4 capitalize ${form.again === again ? "border-action bg-action text-onAction" : "border-line"}`}>
              <input type="radio" name="again" value={again} checked={form.again === again} onChange={() => set({ again })} className="sr-only" />
              {again}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-5 text-sm text-muted">Written answers are read by the PhyCode team only. They are used for research, training or quotes only if you said yes to that in the learning challenge.</p>
      <button type="submit" className={`${primaryAction} mt-4`} disabled={busy}>
        {busy ? "Sending…" : "Send"}
      </button>
      {state && <p role="alert" className="mt-3">{SENT[state]}</p>}
    </form>
  );
}

const CATEGORIES: [string, string][] = [
  ["science", "Wrong physics or maths"],
  ["ai", "Wrong explanation from Phi"],
  ["code", "My code did not run properly"],
  ["simulation", "The simulation looks wrong"],
  ["navigation", "I could not find my way"],
  ["mobile", "Layout problem on a phone"],
  ["translation", "Translation problem"],
  ["other", "Something else"],
];

/** "Report a problem": a category, a few words and the page address. Nothing else from the page is sent. */
export function ReportProblem({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("other");
  const [text, setText] = useState("");
  const [state, setState] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    setOpen(false);
    if (state === "sent" || state === "kept" || state === "refused") {
      setText("");
      setState("");
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !text.trim()) return;
    setBusy(true);
    setState(await sendProblem(category, text, window.location.pathname));
    setBusy(false);
  };
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} data-testid="report-problem">
        Report a problem
      </button>
      {open && (
        <Dialog titleId="report-title" onClose={close}>
          <form onSubmit={submit} className="p-6">
            <h2 id="report-title" className="text-3xl">Report a problem</h2>
            <p className="mt-2 text-sm text-muted">We receive the category, your words and the address of this page. Not your code, not your talk with Phi, not your name.</p>
            {state === "sent" || state === "kept" || state === "refused" ? (
              <>
                <p role="status" className="mt-5" data-testid="report-done">{SENT[state]}</p>
                {state === "refused" && (
                  <button type="button" className={`${secondaryAction} mt-3`} onClick={downloadMyAnswers}>
                    Download my answers
                  </button>
                )}
                <button type="button" className={`${secondaryAction} mt-5`} onClick={close}>Close</button>
              </>
            ) : (
              <>
                <label className="mt-5 block font-medium">
                  What kind of problem?
                  <select className={field} value={category} onChange={(e) => setCategory(e.target.value)}>
                    {CATEGORIES.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label className="mt-5 block font-medium">
                  What happened?
                  <textarea className={field} rows={4} maxLength={1000} required value={text} onChange={(e) => setText(e.target.value)} placeholder="For example: the rocket escaped at 9 km/s, which is below Earth's escape speed." />
                </label>
                <div className="mt-5 flex flex-wrap gap-3">
                  <button type="submit" className={primaryAction} disabled={busy || !text.trim()}>{busy ? "Sending…" : "Send report"}</button>
                  <button type="button" className={secondaryAction} onClick={close}>Cancel</button>
                </div>
                {state && <p role="alert" className="mt-3">{SENT[state]}</p>}
              </>
            )}
          </form>
        </Dialog>
      )}
    </>
  );
}
