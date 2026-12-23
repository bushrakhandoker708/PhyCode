import React, { useEffect, useMemo, useState } from "react";
import { collection, doc, getDoc, getDocs, limit, query } from "firebase/firestore";
import { secondaryAction } from "@/components/Feedback/StatusPanel";
import { useAuth } from "@/components/Auth/AuthProvider";
import LearnFrame, { PANEL } from "@/components/Learn/LearnFrame";
import { firestore } from "@/firebase/firebase";
import { csvCell } from "@/pilot/csv";
import { POST, PRE, scoreOf } from "@/pilot/questions";
import { EVENTS } from "@/pilot/store";

type Row = Record<string, unknown> & { id: string };
interface Data {
  feedback: Row[];
  pilot: Row[];
  events: Row[];
}

const download = (name: string, rows: Row[]) => {
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter((k) => k !== "at");
  const text = [keys.map(csvCell).join(","), ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const mean = (values: number[]) => (values.length ? (values.reduce((s, v) => s + v, 0) / values.length).toFixed(1) : "none");

/**
 * The owner's view of the pilot. The database rules decide who may read; this page only asks.
 * Test, preview and development entries are left out unless chosen, so automated runs never count as people.
 */
export default function PilotDashboard() {
  const { user, loading } = useAuth();
  const [state, setState] = useState<"wait" | "no-db" | "guest" | "refused" | "error" | "ready">("wait");
  const [data, setData] = useState<Data>({ feedback: [], pilot: [], events: [] });
  const [scope, setScope] = useState("production");

  useEffect(() => {
    if (loading) return;
    if (!firestore) return setState("no-db");
    if (!user) return setState("guest");
    const db = firestore;
    (async () => {
      try {
        if (!(await getDoc(doc(db, "admins", user.uid))).exists()) return setState("refused");
        const read = async (name: keyof Data) => (await getDocs(query(collection(db, name), limit(5000)))).docs.map((d) => ({ id: d.id, ...d.data() }));
        const [feedback, pilot, events] = await Promise.all([read("feedback"), read("pilot"), read("events")]);
        setData({ feedback, pilot, events });
        setState("ready");
      } catch (error) {
        setState((error as { code?: string }).code === "permission-denied" ? "refused" : "error");
      }
    })();
  }, [user, loading]);

  const view = useMemo(() => {
    const keep = (r: Row) => scope === "all" || r.env === scope;
    const pilot = data.pilot.filter(keep);
    const events = data.events.filter(keep);
    const feedback = data.feedback.filter(keep);
    const stage = (name: string) => pilot.filter((r) => r.stage === name);
    const pre = stage("pre").map((r) => scoreOf(PRE, (r.answers as Record<string, number>) ?? {}));
    const postByPerson = new Map(stage("post").map((r) => [r.participant, scoreOf(POST, (r.answers as Record<string, number>) ?? {})]));
    const paired = stage("pre").filter((r) => postByPerson.has(r.participant));
    const people = (name: string) => new Set(events.filter((e) => e.name === name).map((e) => e.participant)).size;
    const missions = feedback.filter((r) => r.kind === "mission");
    return {
      consented: stage("consent").length,
      pre,
      post: Array.from(postByPerson.values()),
      paired: paired.length,
      transfer: stage("transfer"),
      funnel: EVENTS.map((name) => [name, people(name)] as const),
      missions,
      problems: feedback.filter((r) => r.kind === "problem"),
      rows: { pilot, events, feedback },
    };
  }, [data, scope]);

  const message: Record<string, string> = {
    wait: "Loading…",
    "no-db": "This copy of PhyCode has no database settings.",
    guest: "Sign in with the owner account to see this page.",
    refused: "This page is only for the PhyCode owner. The database refused the request.",
    error: "The database could not be reached. Try again later.",
  };
  return (
    <LearnFrame title="Pilot dashboard" lead="Answers from consenting adults. No names or emails are stored.">
      {state !== "ready" ? (
        <p className="text-xl" role="status" data-testid="dashboard-state">{message[state]}</p>
      ) : (
        <div className="space-y-8" data-testid="dashboard">
          <label className="block text-lg">
            Which entries:{" "}
            <select className="rounded border border-line bg-paper p-2" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="production">The live site only</option>
              <option value="preview">Preview sites</option>
              <option value="development">Development</option>
              <option value="test">Automated tests</option>
              <option value="all">Everything</option>
            </select>
          </label>
          <section className={PANEL}>
            <h2 className="text-3xl">The challenge</h2>
            <ul className="mt-3 space-y-1 text-lg">
              <li>Joined with the evaluation choice: {view.consented}</li>
              <li>Before-test: {view.pre.length} people, mean {mean(view.pre)} of 4</li>
              <li>After-test: {view.post.length} people, mean {mean(view.post)} of 4. Both tests: {view.paired} people.</li>
              <li>
                Solved the fluid problem alone: {view.transfer.length}, with halving-level efficiency: {view.transfer.filter((r) => r.efficient).length}
              </li>
            </ul>
            <p className="mt-3 text-muted">With so few people these numbers describe this group only. They are not evidence that PhyCode works.</p>
          </section>
          <section className={PANEL}>
            <h2 className="text-3xl">Steps reached (people)</h2>
            <ul className="mt-3 grid gap-1 text-lg sm:grid-cols-2">
              {view.funnel.map(([name, n]) => (
                <li key={name}>
                  {name.replace(/_/g, " ")}: {n}
                </li>
              ))}
            </ul>
          </section>
          <section className={PANEL}>
            <h2 className="text-3xl">Mission feedback ({view.missions.length})</h2>
            <p className="mt-2 text-lg">
              Easy to understand: {mean(view.missions.map((r) => Number(r.ease)).filter((n) => n > 0))}. Simulation helped: {mean(view.missions.map((r) => Number(r.simulation)).filter((n) => n > 0))}. Phi helped:{" "}
              {mean(view.missions.map((r) => Number(r.phi)).filter((n) => n > 0))}. Would use again: {view.missions.filter((r) => r.again === "yes").length} yes, {view.missions.filter((r) => r.again === "maybe").length} maybe,{" "}
              {view.missions.filter((r) => r.again === "no").length} no.
            </p>
            <ul className="mt-3 space-y-2">
              {view.missions
                .filter((r) => r.confused || r.improve)
                .slice(0, 50)
                .map((r) => (
                  <li key={r.id} className="border-t border-line pt-2">
                    {String(r.confused || "")} {r.improve ? `Improve: ${String(r.improve)}` : ""}
                  </li>
                ))}
            </ul>
          </section>
          <section className={PANEL}>
            <h2 className="text-3xl">Problem reports ({view.problems.length})</h2>
            <ul className="mt-3 space-y-2">
              {view.problems.slice(0, 100).map((r) => (
                <li key={r.id} className="border-t border-line pt-2">
                  <strong>{String(r.category)}</strong> on {String(r.page)}: {String(r.text)}
                </li>
              ))}
            </ul>
          </section>
          <div className="flex flex-wrap gap-3">
            <button type="button" className={secondaryAction} onClick={() => download("phycode-pilot.csv", view.rows.pilot)}>Download the challenge (CSV)</button>
            <button type="button" className={secondaryAction} onClick={() => download("phycode-feedback.csv", view.rows.feedback)}>Download feedback (CSV)</button>
            <button type="button" className={secondaryAction} onClick={() => download("phycode-events.csv", view.rows.events)}>Download events (CSV)</button>
          </div>
        </div>
      )}
    </LearnFrame>
  );
}
