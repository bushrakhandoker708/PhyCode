/**
 * One way to speak to four AI services. Server only. The key never leaves this file except in the request to the chosen service.
 * Plain requests, so the project needs no extra package. Model names and prices come from the owner's settings, because they change often.
 */
export type ProviderId = "anthropic" | "openai" | "gemini" | "ollama";
export interface Settings {
  provider: ProviderId;
  model: string;
  key: string;
  base: string;
  /** US dollars for a million tokens. */
  price: { in: number; out: number };
  maxIn: number;
  maxOut: number;
}
export interface Said {
  text: string;
  tokensIn: number;
  tokensOut: number;
  /** The answer was cut at the limit. */
  cut: boolean;
  refused: boolean;
}
interface Adapter {
  base: string;
  /** Only where the price is known from the documentation. Everybody else has to set the model and its prices. */
  usual?: { model: string; in: number; out: number };
  /** schema: a JSON schema the answer must follow, where the provider can enforce one. */
  request: (s: Settings, system: string, text: string, schema?: object) => { path: string; headers: Record<string, string>; body: unknown };
  read: (data: any) => Said;
}
const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);
const count = (value: unknown) => (Number(value) > 0 ? Number(value) : 0);

export const ADAPTERS: Record<ProviderId, Adapter> = {
  anthropic: {
    base: "https://api.anthropic.com/v1",
    usual: { model: "claude-opus-5-5", in: 4, out: 20 },
    request: (s, system, text) => ({ path: "/messages", headers: { "x-api-key": s.key, "anthropic-version": "2023-06-01" }, body: { model: s.model, max_tokens: s.maxOut, output_config: { effort: "low" }, system, messages: [{ role: "user", content: text }] } }),
    read: (data) => ({
      text: list(data?.content).flatMap((block) => (block?.type === "text" && block.text ? [block.text] : [])).join("\n"),
      tokensIn: count(data?.usage?.input_tokens), tokensOut: count(data?.usage?.output_tokens), cut: data?.stop_reason === "max_tokens", refused: data?.stop_reason === "refusal",
    }),
  },
  openai: {
    base: "https://api.openai.com/v1",
    request: (s, system, text) => ({ path: "/chat/completions", headers: { authorization: `Bearer ${s.key}` }, body: { model: s.model, max_completion_tokens: s.maxOut, messages: [{ role: "system", content: system }, { role: "user", content: text }] } }),
    read: (data) => {
      const choice = list(data?.choices)[0];
      return { text: String(choice?.message?.content ?? ""), tokensIn: count(data?.usage?.prompt_tokens), tokensOut: count(data?.usage?.completion_tokens), cut: choice?.finish_reason === "length", refused: Boolean(choice?.message?.refusal) || choice?.finish_reason === "content_filter" };
    },
  },
  gemini: {
    base: "https://generativelanguage.googleapis.com/v1beta",
    request: (s, system, text, schema) => ({ path: `/models/${encodeURIComponent(s.model)}:generateContent`, headers: { "x-goog-api-key": s.key }, body: { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text }] }], generationConfig: { maxOutputTokens: s.maxOut, ...(schema ? { responseMimeType: "application/json" } : {}) } } }),
    read: (data) => {
      const first = list(data?.candidates)[0];
      const used = data?.usageMetadata;
      return {
        text: list(first?.content?.parts).flatMap((part) => (part?.text && !part.thought ? [part.text] : [])).join(""),
        tokensIn: count(used?.promptTokenCount), tokensOut: count(used?.candidatesTokenCount) + count(used?.thoughtsTokenCount),
        cut: first?.finishReason === "MAX_TOKENS", refused: Boolean(data?.promptFeedback?.blockReason) || ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST"].includes(first?.finishReason),
      };
    },
  },
  // Runs on the owner's own computer, so it costs nothing and no text leaves it.
  ollama: {
    base: "http://127.0.0.1:11434",
    request: (s, system, text, schema) => ({ path: "/api/chat", headers: {}, body: { model: s.model, stream: false, think: false, ...(schema ? { format: schema } : {}), options: { num_predict: s.maxOut, num_ctx: 8192, temperature: 0.2 }, messages: [{ role: "system", content: system }, { role: "user", content: text }] } }),
    read: (data) => ({ text: String(data?.message?.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, ""), tokensIn: count(data?.prompt_eval_count), tokensOut: count(data?.eval_count), cut: data?.done_reason === "length", refused: false }),
  },
};

type Env = Record<string, string | undefined>;
const above = (value: string | undefined, usual: number, max = Infinity) => (Number(value) > 0 ? Math.min(Number(value), max) : usual);
const here = (url: URL) => ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

/** The chosen service, or the reason why there is none. The reason never contains a key. */
export function settingsFrom(env: Env): { ok: true; settings: Settings } | { ok: false; why: string } {
  const no = (why: string) => ({ ok: false as const, why });
  // PHI_AI=on with ANTHROPIC_API_KEY is the older way to switch it on.
  const name = env.PHI_PROVIDER?.trim().toLowerCase() || (env.PHI_AI === "on" ? "anthropic" : "");
  if (!name || name === "off") return no("No provider is chosen.");
  if (!(name in ADAPTERS)) return no("PHI_PROVIDER must be anthropic, openai, gemini or ollama.");
  const provider = name as ProviderId;
  const adapter = ADAPTERS[provider];
  const key = (env.PHI_API_KEY || (provider === "anthropic" ? env.ANTHROPIC_API_KEY : "") || "").trim();
  if (provider !== "ollama" && (key.length <= 10 || /^your-/i.test(key))) return no("PHI_API_KEY is missing.");
  const model = env.PHI_MODEL?.trim() || adapter.usual?.model || "";
  if (!/^[\w.:/-]{2,80}$/.test(model)) return no("PHI_MODEL is missing.");
  const known = adapter.usual?.model === model ? adapter.usual : undefined;
  const price = provider === "ollama" ? { in: 0, out: 0 } : { in: above(env.PHI_PRICE_IN, known?.in ?? 0), out: above(env.PHI_PRICE_OUT, known?.out ?? 0) };
  // Without prices the daily budget could not be kept.
  if (provider !== "ollama" && !(price.in > 0 && price.out > 0)) return no("PHI_PRICE_IN and PHI_PRICE_OUT are missing for this model.");
  // On Vercel every server keeps its own counts, so the daily budget holds per server, not for the whole site.
  // A paid provider stays off there until the owner accepts that in writing.
  if (provider !== "ollama" && env.VERCEL && env.PHI_ACCEPT_PER_SERVER_LIMITS !== "yes")
    return no("On Vercel each server counts on its own. Set PHI_ACCEPT_PER_SERVER_LIMITS=yes to accept that the daily budget holds per server.");
  let base = adapter.base;
  if (env.PHI_BASE_URL?.trim()) {
    try {
      const url = new URL(env.PHI_BASE_URL.trim());
      if (url.protocol !== "https:" && !(url.protocol === "http:" && here(url))) return no("PHI_BASE_URL must use https, or be on this computer.");
      base = url.href.replace(/\/+$/, "");
    } catch {
      return no("PHI_BASE_URL is not an address.");
    }
  }
  return { ok: true, settings: { provider, model, key, base, price, maxIn: above(env.PHI_MAX_INPUT_TOKENS, 12_000, 60_000), maxOut: above(env.PHI_MAX_OUTPUT_TOKENS, 1500, 8000) } };
}

/** The request body has at least as many bytes as tokens, in every language, so this is never too low. */
export const worstTokens = (system: string, text: string) => Buffer.byteLength(system) + Buffer.byteLength(text) + 50;
export const costOf = ({ price }: Settings, tokensIn: number, tokensOut: number) => (tokensIn * price.in + tokensOut * price.out) / 1e6;

/** Throws when the service cannot be reached. A refused request (4xx, 5xx) gives null: it costs nothing. */
export async function speak(s: Settings, system: string, text: string, address?: string, schema?: object): Promise<Said | null> {
  const adapter = ADAPTERS[s.provider];
  const { path, headers, body } = adapter.request(s, system, text, schema);
  const response = await fetch(address ?? `${s.base}${path}`, {
    method: "POST", redirect: "error", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body),
    signal: AbortSignal.timeout(s.provider === "ollama" ? 55_000 : 25_000), // A local model is loaded by the first question.
  });
  if (!response.ok) {
    console.error(`The AI model answered ${response.status}`); // Never the key or the student's text.
    return null;
  }
  return adapter.read(await response.json());
}
