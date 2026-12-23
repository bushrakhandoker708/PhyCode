import type { User } from "firebase/auth";
import { doc, runTransaction, serverTimestamp, setDoc } from "firebase/firestore";
import { withDeadline } from "@/lib/deadline";
import { firestore } from "./firebase";

const LISTS = ["likedProblems", "dislikedProblems", "solvedProblems", "starredProblems"];

/**
 * Creates the profile if it does not exist and fills in fields that are missing.
 * Safe to repeat: progress and any other existing field are never replaced.
 */
export function ensureUserProfile(user: User, displayName = user.displayName ?? ""): Promise<void> {
  const db = firestore;
  if (!db) return Promise.reject(new Error("Firebase is not configured"));
  const ref = doc(db, "users", user.uid);
  return withDeadline(
    runTransaction(db, async (transaction) => {
      const snap = await transaction.get(ref);
      const now = snap.data() ?? {};
      const missing: Record<string, unknown> = {};
      for (const list of LISTS) if (!Array.isArray(now[list])) missing[list] = [];
      if (!now.uid) missing.uid = user.uid;
      if (!now.email && user.email) missing.email = user.email;
      if (!now.displayName && displayName) missing.displayName = displayName;
      if (!now.createdAt) missing.createdAt = serverTimestamp();
      if (Object.keys(missing).length === 0) return;
      transaction.set(ref, { ...missing, updatedAt: serverTimestamp() }, { merge: true });
    }),
    10000
  );
}

async function save(user: User, fields: Record<string, unknown>): Promise<void> {
  if (!firestore) throw { code: "not-configured" };
  const ref = doc(firestore, "users", user.uid);
  await withDeadline(setDoc(ref, { uid: user.uid, ...fields, updatedAt: serverTimestamp() }, { merge: true }), 10000);
}

export const saveDisplayName = (user: User, displayName: string) => save(user, { displayName });

export const BIO_LIMIT = 300;
export const saveAbout = (user: User, bio: string, interests: string[]) => save(user, { bio: bio.trim().slice(0, BIO_LIMIT), interests });
