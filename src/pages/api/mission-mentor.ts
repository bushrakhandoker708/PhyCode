import type { NextApiRequest, NextApiResponse } from "next";
import { callerOf, sameSite } from "@/lib/caller";
import { costOf, settingsFrom, speak, worstTokens } from "@/lib/phiProviders";
import { quota } from "@/lib/quota";
import { ACTIONS, allowedFor, lexical, promptFor, readReply, RULES, schemaFor, type ActionId } from "@/mission/mentor";

export const config = { api: { bodyParser: { sizeLimit: "8kb" } } };

/**
 * Phi in a mission: the student's words and the facts of their failed run go in, one allowed teaching step comes out.
 * With no model, or when the model breaks a rule, the written step chosen by word matching is sent, and it says so.
 * It uses the same daily allowance as Phi's other AI answers.
 */
const chosen = settingsFrom(process.env);
const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use POST." });
  }
  if (!sameSite(req)) return res.status(403).json({ error: "Ask from a PhyCode page." });
  const caller = await callerOf(req, res);
  if (!caller) return res.status(401).json({ error: "Your sign-in has ended. Sign in again." });
  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const words = text(body.text, 400);
  const finding = typeof body.finding === "string" && /^[\w-]{1,40}$/.test(body.finding) ? body.finding : "";
  const evidence = text(body.evidence, 600).replace(/[<>]/g, "");
  if (!words || !finding) return res.status(400).json({ error: "Write what you were thinking, in up to 400 characters." });
  // The step Phi Diagnose chose in the browser, if any. It only counts when the run allows it.
  const step = typeof body.step === "string" && allowedFor(finding).includes(body.step as ActionId) ? (body.step as ActionId) : undefined;
  const chosenBy = step ? ("diagnose" as const) : ("words" as const);

  const written = () => {
    const action = step ?? lexical(words, finding);
    return { action, text: ACTIONS[action].written, mode: "written" as const, chosenBy };
  };
  if (!chosen.ok) return res.status(200).json(written());
  const { settings } = chosen;
  const prompt = promptFor(finding, evidence, words, step);
  const now = Date.now();
  const permit = quota().reserve(caller, "explain", costOf(settings, worstTokens(RULES, prompt), settings.maxOut), now);
  if (!permit.ok) return res.status(200).json({ ...written(), limited: permit.why });
  const started = Date.now();
  try {
    const said = await speak(settings, RULES, prompt, undefined, schemaFor(finding, step));
    permit.settle({ dollars: said ? costOf(settings, said.tokensIn, said.tokensOut) : 0, counts: Boolean(said) });
    const parsed = said && !said.refused ? readReply(said.text, finding, `${evidence} ${words}`) : { action: null, reply: null };
    if (!parsed.action) return res.status(200).json({ ...written(), modelFailed: true });
    // The model's choice stands even when its words broke a rule; then the written words of that step are shown.
    const by = step ? chosenBy : ("model" as const);
    if (!parsed.reply) return res.status(200).json({ action: parsed.action, text: ACTIONS[parsed.action].written, mode: "chosen", chosenBy: by, model: settings.model, ms: Date.now() - started });
    return res.status(200).json({ action: parsed.action, text: parsed.reply, mode: "model", chosenBy: by, model: settings.model, ms: Date.now() - started });
  } catch (error) {
    permit.settle({ dollars: 0, counts: false });
    console.error("The mission mentor could not reach the model:", (error as Error).name);
    return res.status(200).json({ ...written(), modelFailed: true });
  }
}
