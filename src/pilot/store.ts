import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { firestore } from "@/firebase/firebase";

/**
 * Feedback, problem reports, the learning challenge and anonymous usage events.
 * Nothing here holds a name, an email, code or a chat. A participant is a random id made in this browser.
 * Every write creates a new document and never changes one, so a retry with the same id cannot count twice.
 */
const PARTICIPANT = "phycode-participant-v1";
const CONSENT = "phycode-consent-v1";
const QUEUE = "phycode-outbox-v1";
const SEEN = "phycode-events-v1";
/** A copy of this browser's own answers (feedback, reports, the challenge), so a tester can download them. Never events. */
const MINE = "phycode-my-answers-v1";

export interface Consents {
  adult: boolean;
  analytics: boolean;
  evaluation: boolean;
  shareText: boolean;
  training: boolean;
  quote: boolean;
}
export const NO_CONSENT: Consents = { adult: false, analytics: false, evaluation: false, shareText: false, training: false, quote: false };

const local = () => (typeof window === "undefined" ? null : window.localStorage);
const read = <T,>(key: string, fallback: T): T => {
  try {
    const text = local()?.getItem(key);
    return text ? (JSON.parse(text) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    local()?.setItem(key, JSON.stringify(value));
  } catch {} // Private windows may refuse storage; then nothing is kept.
};
const randomId = () => {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

export function participant(): string {
  let id = read<string>(PARTICIPANT, "");
  if (!/^[0-9a-f]{24}$/.test(id)) {
    id = randomId();
    write(PARTICIPANT, id);
  }
  return id;
}
/** A new random id, so earlier answers in this browser can no longer be linked to later ones. */
export function forgetParticipant() {
  write(PARTICIPANT, randomId());
  write(CONSENT, NO_CONSENT);
  write(MINE, []);
}
export const consents = (): Consents => ({ ...NO_CONSENT, ...read<Partial<Consents>>(CONSENT, {}) });
export const saveConsents = (value: Consents) => write(CONSENT, value);

/** Which copy of the site wrote it. Automated browsers are marked, so tests never count as people. */
export function environment(): "production" | "preview" | "development" | "test" {
  if (typeof navigator !== "undefined" && navigator.webdriver) return "test";
  const vercel = process.env.NEXT_PUBLIC_VERCEL_ENV;
  if (vercel === "production" || vercel === "preview") return vercel;
  return process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_FIREBASE_EMULATOR ? "production" : "development";
}

interface Item {
  path: string;
  data: Record<string, unknown>;
}
/** Sends what is waiting. Something that cannot reach the server stays in this browser and is sent next time. */
export async function flush(): Promise<"sent" | "kept" | "refused" | "off"> {
  if (!firestore) return "off";
  const queue = read<Item[]>(QUEUE, []);
  let result: "sent" | "kept" | "refused" = "sent";
  const left: Item[] = [];
  for (const item of queue) {
    try {
      await setDoc(doc(firestore, item.path), { ...item.data, at: serverTimestamp() });
    } catch (error) {
      const code = (error as { code?: string }).code ?? "";
      // Refused means it was already sent, or the site does not accept it yet (its database rules are not published).
      // Answers are kept so they are not lost and can be downloaded; usage events are dropped.
      if (code === "permission-denied" || code === "invalid-argument") {
        result = result === "kept" ? "kept" : "refused";
        if (!item.path.startsWith("events/")) left.push(item);
      } else {
        left.push(item);
        result = "kept";
      }
    }
  }
  write(QUEUE, left);
  return result;
}
function enqueue(path: string, data: Record<string, unknown>) {
  const queue = read<Item[]>(QUEUE, []).filter((item) => item.path !== path).slice(-40);
  write(QUEUE, [...queue, { path, data }]);
  if (!path.startsWith("events/")) write(MINE, [...read<Item[]>(MINE, []).filter((item) => item.path !== path).slice(-60), { path, data: { ...data, savedAt: new Date().toISOString() } }]);
}

/** This browser's own answers, as a file the tester can send by hand. It holds the random id, not a name. */
export function downloadMyAnswers() {
  const mine = read<Item[]>(MINE, []);
  const file = new Blob([JSON.stringify({ site: "PhyCode", made: new Date().toISOString(), participant: participant(), answers: mine.map(({ path, data }) => ({ kind: path.split("/")[0], ...data })) }, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `phycode-answers-${participant().slice(0, 6)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export const myAnswerCount = () => read<Item[]>(MINE, []).length;

const clean = (text: unknown, max: number) => (typeof text === "string" ? text.replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max) : "");

export interface MissionFeedback {
  mission: string;
  ease: number;
  simulation: number;
  phi: number;
  useful: string;
  confused: string;
  improve: string;
  again: string;
}
export async function sendFeedback(feedback: MissionFeedback) {
  const who = participant();
  const c = consents();
  enqueue(`feedback/${who}-${clean(feedback.mission, 40)}-${randomId().slice(0, 8)}`, {
    kind: "mission", participant: who, env: environment(), mission: clean(feedback.mission, 40),
    ease: feedback.ease, simulation: feedback.simulation, phi: feedback.phi, useful: clean(feedback.useful, 20),
    confused: clean(feedback.confused, 600), improve: clean(feedback.improve, 600), again: clean(feedback.again, 5),
    research: c.shareText, training: c.training, quote: c.quote,
  });
  return flush();
}
export async function sendProblem(category: string, text: string, page: string) {
  const who = participant();
  enqueue(`feedback/${who}-problem-${randomId().slice(0, 8)}`, { kind: "problem", participant: who, env: environment(), category: clean(category, 20), text: clean(text, 1000), page: clean(page.split(/[?#]/)[0], 100) });
  return flush();
}
/** One stage of the learning challenge. Only the chosen answers are stored; the dashboard computes the score. */
export async function sendStage(stage: "consent" | "pre" | "post" | "transfer", data: Record<string, unknown>) {
  const who = participant();
  enqueue(`pilot/${who}-${stage}`, { participant: who, stage, env: environment(), ...data });
  return flush();
}

export const EVENTS = [
  "landing_page_viewed", "first_mission_started", "prediction_submitted", "simulation_started", "code_executed", "incorrect_attempt", "hint_requested",
  "diagnosis_offered", "diagnosis_rejected", "code_repaired", "mission_completed", "assessment_started", "assessment_completed", "transfer_completed", "feedback_submitted",
] as const;
export type EventName = (typeof EVENTS)[number];
/**
 * Counts one anonymous event, only with the analytics consent. The same event with the same key is counted once per browser,
 * so a refresh, a second render or a retry adds nothing.
 */
export function track(name: EventName, key = "", detail: Record<string, string | number> = {}) {
  if (typeof window === "undefined" || !consents().analytics || environment() === "test") return;
  const seen = read<string[]>(SEEN, []);
  const id = `${name}-${clean(key, 40).replace(/[^\w-]/g, "")}`;
  if (seen.includes(id)) return;
  write(SEEN, [...seen, id].slice(-300));
  const who = participant();
  const safe: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(detail)) if (["stage", "kind", "mission"].includes(k)) safe[k] = clean(String(v), 40); else if (k === "calls") safe[k] = Math.max(0, Math.round(Number(v)) || 0);
  enqueue(`events/${who}-${id}`, { name, participant: who, env: environment(), ...safe });
  void flush();
}
