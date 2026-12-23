import type { User } from "firebase/auth";
import { arrayRemove, arrayUnion, doc, getDoc, runTransaction, serverTimestamp, type DocumentData, type Transaction } from "firebase/firestore";
import { firestore } from "@/firebase/firebase";
import { withDeadline } from "./deadline";

// All writes go to the signed-in student's own document, plus the public like counters.

export interface Progress {
  liked: boolean;
  disliked: boolean;
  starred: boolean;
  solved: boolean;
}
export const NO_PROGRESS: Progress = { liked: false, disliked: false, starred: false, solved: false };

const LIMIT = 10000;
const has = (data: DocumentData | undefined, field: string, id: string) => Array.isArray(data?.[field]) && data![field].includes(id);

function database() {
  if (!firestore) throw new Error("Firebase is not configured");
  return firestore;
}

/** Writes with merge, so it works even if the profile does not exist yet. Call it after every read. */
function saveProfile(transaction: Transaction, user: User, change: DocumentData) {
  transaction.set(doc(database(), "users", user.uid), { uid: user.uid, ...change, updatedAt: serverTimestamp() }, { merge: true });
}

export async function loadProgress(uid: string, problemId: string): Promise<Progress> {
  const data = (await withDeadline(getDoc(doc(database(), "users", uid)), LIMIT)).data();
  return {
    liked: has(data, "likedProblems", problemId),
    disliked: has(data, "dislikedProblems", problemId),
    starred: has(data, "starredProblems", problemId),
    solved: has(data, "solvedProblems", problemId),
  };
}

/** Switches a like or dislike, removes the opposite one, and returns what is now stored. */
export function toggleVote(user: User, problemId: string, vote: "like" | "dislike") {
  const db = database();
  return withDeadline(
    runTransaction(db, async (transaction) => {
      const problemRef = doc(db, "problems", problemId);
      const profile = (await transaction.get(doc(db, "users", user.uid))).data();
      const problem = (await transaction.get(problemRef)).data();
      if (!problem) throw new Error("This problem no longer exists");

      const before = { liked: has(profile, "likedProblems", problemId), disliked: has(profile, "dislikedProblems", problemId) };
      const after = {
        liked: vote === "like" ? !before.liked : false,
        disliked: vote === "dislike" ? !before.disliked : false,
      };
      const count = (field: string, was: boolean, is: boolean) => Math.max(0, (Number(problem[field]) || 0) + Number(is) - Number(was));
      const likes = count("likes", before.liked, after.liked);
      const dislikes = count("dislikes", before.disliked, after.disliked);

      saveProfile(transaction, user, {
        likedProblems: after.liked ? arrayUnion(problemId) : arrayRemove(problemId),
        dislikedProblems: after.disliked ? arrayUnion(problemId) : arrayRemove(problemId),
      });
      transaction.update(problemRef, { likes, dislikes });
      return { ...after, likes, dislikes };
    }),
    LIMIT
  );
}

export function toggleStar(user: User, problemId: string): Promise<boolean> {
  const db = database();
  return withDeadline(
    runTransaction(db, async (transaction) => {
      const starred = !has((await transaction.get(doc(db, "users", user.uid))).data(), "starredProblems", problemId);
      saveProfile(transaction, user, { starredProblems: starred ? arrayUnion(problemId) : arrayRemove(problemId) });
      return starred;
    }),
    LIMIT
  );
}

export function markSolved(user: User, problemId: string): Promise<void> {
  const db = database();
  return withDeadline(
    runTransaction(db, async (transaction) => {
      const profile = (await transaction.get(doc(db, "users", user.uid))).data();
      if (has(profile, "solvedProblems", problemId)) return;
      saveProfile(transaction, user, {
        solvedProblems: arrayUnion(problemId),
        totalSubmissions: (Number(profile?.totalSubmissions) || 0) + 1,
        successfulSubmissions: (Number(profile?.successfulSubmissions) || 0) + 1,
        lastSolved: new Date().toISOString(),
      });
    }),
    LIMIT
  );
}
