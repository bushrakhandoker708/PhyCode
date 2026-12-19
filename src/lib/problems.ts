import { collection, doc, getDocFromServer, getDocsFromServer, orderBy, query } from "firebase/firestore";
import { firestore } from "@/firebase/firebase";
import type { DBProblem } from "@/utils/types/problem";

const word = (value: unknown, fallback = "") => (typeof value === "string" && value.trim() ? value.trim() : fallback);

export async function loadProblems(): Promise<DBProblem[]> {
  if (!firestore) throw { code: "not-configured" };
  const snap = await getDocsFromServer(query(collection(firestore, "problems"), orderBy("order", "asc")));
  return snap.docs.map((item) => {
    const data = item.data();
    return {
      id: item.id,
      title: word(data.title, "Untitled problem"),
      category: word(data.category, "Other"),
      difficulty: word(data.difficulty, "Unknown"),
      likes: Number(data.likes) || 0,
      dislikes: Number(data.dislikes) || 0,
      order: Number(data.order) || 0,
      videoId: word(data.videoId) || undefined,
      link: /^https:\/\//.test(word(data.link)) ? word(data.link) : undefined,
    };
  });
}

export async function loadSolved(uid: string): Promise<string[]> {
  if (!firestore) return [];
  const solved = (await getDocFromServer(doc(firestore, "users", uid))).data()?.solvedProblems;
  return Array.isArray(solved) ? solved : [];
}
