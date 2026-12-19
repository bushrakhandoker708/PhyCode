import { createPublicKey, createVerify } from "node:crypto";
import type { NextApiRequest, NextApiResponse } from "next";
import { emulatorMode } from "@/firebase/config";
import { quota, type Caller } from "./quota";
import { clientOf } from "./rateLimit";

/** Who is calling. A student is proven by Firebase's signature, a guest by our own signed cookie. Nothing in the request body counts. */
const CERTIFICATES = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const COOKIE = "phycode_guest";
let keys: { list: Record<string, string>; until: number } | null = null;

async function certificates(): Promise<Record<string, string>> {
  if (keys && keys.until > Date.now()) return keys.list;
  const response = await fetch(CERTIFICATES, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("Google's certificates are not available");
  const seconds = Number(/max-age=(\d+)/.exec(response.headers.get("cache-control") ?? "")?.[1] ?? 3600);
  keys = { list: await response.json(), until: Date.now() + seconds * 1000 };
  return keys.list;
}

/** Follows Firebase's rules for checking an ID token without the Admin SDK. Returns the user id, or null. */
export async function verifyStudent(token: string, project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, emulator = emulatorMode, list = certificates): Promise<string | null> {
  const parts = token.split(".");
  if (parts.length !== 3 || !project) return null;
  try {
    const read = (text: string) => JSON.parse(Buffer.from(text, "base64url").toString("utf8"));
    const head = read(parts[0]);
    const body = read(parts[1]);
    const now = Date.now() / 1000;
    const fits =
      body.aud === project && body.iss === `https://securetoken.google.com/${project}` && typeof body.sub === "string" && body.sub.length > 0 && body.sub.length <= 128 &&
      body.exp > now && body.iat <= now + 60 && (body.auth_time ?? 0) <= now + 60;
    if (!fits) return null;
    // The test emulator does not sign its tokens. It only exists for "demo-" projects, which are never real.
    if (emulator && head.alg === "none") return body.sub;
    if (head.alg !== "RS256" || typeof head.kid !== "string") return null;
    const certificate = (await list())[head.kid];
    if (!certificate) return null;
    const signed = createVerify("RSA-SHA256").update(`${parts[0]}.${parts[1]}`).verify(createPublicKey(certificate), Buffer.from(parts[2], "base64url"));
    return signed ? body.sub : null;
  } catch {
    return null;
  }
}

/** Null when a token was sent that is not valid. That must not quietly become a guest. */
export async function callerOf(req: NextApiRequest, res: NextApiResponse): Promise<Caller | null> {
  const address = clientOf(req);
  const token = /^Bearer (\S+)$/.exec(req.headers.authorization ?? "")?.[1];
  if (token) {
    const id = await verifyStudent(token);
    return id ? { role: "student", id, address } : null;
  }
  let id = quota().readGuest(req.cookies[COOKIE]);
  if (!id) {
    const guest = quota().newGuest();
    id = guest.id;
    res.setHeader("Set-Cookie", `${COOKIE}=${guest.cookie}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=31536000${process.env.NODE_ENV === "production" && !emulatorMode ? "; Secure" : ""}`);
  }
  return { role: "guest", id, address };
}

/** Another website must not spend a student's allowance. */
export function sameSite(req: NextApiRequest) {
  const { origin, host } = req.headers;
  if (!origin) return req.headers["sec-fetch-site"] === undefined || req.headers["sec-fetch-site"] === "same-origin";
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
