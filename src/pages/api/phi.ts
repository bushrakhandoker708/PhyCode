import type { NextApiRequest, NextApiResponse } from "next";
import { callerOf, sameSite } from "@/lib/caller";
import { askModel, factsFor, modelInfo, modelReady, tooLong, worstCost, type Question } from "@/lib/phiModel";
import { nextDay, quota, type Refusal } from "@/lib/quota";
import { subjectBy } from "@/phi/registry";

export const config = { api: { bodyParser: { sizeLimit: "16kb" } } };

/**
 * GET says whether the AI model can be used and how many answers are left.
 * POST asks it one question. Everything else that Phi does happens in the browser and needs no limit.
 */
const WHY: Record<Refusal["why"], string> = {
  "sign-in": "Sign in to use this.",
  minute: "That was quick. Wait a moment, then ask again.",
  busy: "Your last question is still being answered.",
  day: "You have used today's extended AI explanations. You can still investigate experiments, check equations and review your mistakes.",
  budget: "PhyCode has used today's AI budget for everyone. You can still investigate experiments, check equations and review your mistakes.",
};

type Done = { status: number; body: Record<string, unknown> };
// The same request sent twice, by a double click or a retry, is answered and counted once.
const answered = new Map<string, { at: number; result: Promise<Done> }>();
const KEEP = 10 * 60_000;

const word = (value: unknown, max: number) => (typeof value === "string" && value.length <= max ? value : undefined);
const name = (value: unknown) => (typeof value === "string" && /^[\w-]{1,40}$/.test(value) ? value : undefined);

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Use GET or POST." });
  }
  if (!sameSite(req)) return res.status(403).json({ error: "Ask from a PhyCode page." });
  const caller = await callerOf(req, res);
  if (!caller) return res.status(401).json({ error: "Your sign-in has ended. Sign in again." });
  const now = Date.now();
  if (req.method === "GET") return res.status(200).json({ ready: modelReady, role: caller.role, left: modelReady ? quota().left(caller, "explain", now) : 0, resetAt: nextDay(now), local: modelInfo?.local ?? false, model: modelInfo?.model });

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;
  const text = word(body.text, 1000)?.trim();
  const id = typeof body.id === "string" && /^[\w-]{8,64}$/.test(body.id) ? body.id : null;
  if (!text || !id) return res.status(400).json({ error: "Write a question of up to 1000 characters." });
  if (body.exam === true) return res.status(403).json({ error: "Answer this one alone. Phi explains everything afterwards." });
  if (!modelReady) return res.status(503).json({ error: "The AI model is switched off on this server.", off: true });

  const question: Question = {
    text, topic: subjectBy(word(body.topic, 60))?.key, language: body.language === "bn" || body.language === "both" ? body.language : "en",
    depth: name(body.depth), equation: name(body.equation), concept: name(body.concept), claim: name(body.claim), code: word(body.code, 2000), selection: word(body.selection, 300),
  };
  if (tooLong(question)) return res.status(413).json({ error: "This question with its code is too long for the AI model. Send less code." });
  answered.forEach((entry, old) => now - entry.at > KEEP && answered.delete(old));
  const same = `${caller.role}:${caller.id}:${id}`;
  let entry = answered.get(same);
  if (!entry) {
    const permit = quota().reserve(caller, "explain", worstCost(question), now);
    if (!permit.ok) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((permit.retryAt - now) / 1000))));
      return res.status(429).json({ error: WHY[permit.why], why: permit.why, retryAt: permit.retryAt });
    }
    const work = async (): Promise<Done> => {
      const answer = await askModel(question);
      permit.settle({ dollars: answer.dollars ?? worstCost(question), counts: answer.ok });
      if (!answer.ok) return { status: 502, body: { error: "The AI model did not give an answer. This did not use up your allowance." } };
      return { status: 200, body: { text: answer.text, conflict: answer.conflict, unsure: answer.unsure, sources: answer.sources, model: modelInfo?.model, facts: factsFor(question).slice(0, 4), left: permit.left, resetAt: nextDay(now) } };
    };
    entry = { at: now, result: work() };
    answered.set(same, entry);
  }
  const { status, body: reply } = await entry.result;
  if (status !== 200) answered.delete(same); // A new try may work.
  return res.status(status).json(reply);
}
