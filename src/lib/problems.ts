import { collection, doc, getDocFromServer, getDocsFromServer, orderBy, query } from "firebase/firestore";
import { firestore } from "@/firebase/firebase";
import { withDeadline } from "@/lib/deadline";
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

export interface Student {
  displayName: string;
  solved: string[];
  starred: string[];
  createdAt: Date | null;
  lastSolved: Date | null;
  bio: string;
  interests: string[];
}

const ids = (value: unknown) => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);

export async function loadStudent(uid: string): Promise<Student> {
  if (!firestore) throw { code: "not-configured" };
  const data = (await withDeadline(getDocFromServer(doc(firestore, "users", uid)), 9000)).data();
  const created = data?.createdAt;
  return {
    displayName: word(data?.displayName),
    solved: ids(data?.solvedProblems),
    starred: ids(data?.starredProblems),
    lastSolved: Number.isNaN(Date.parse(word(data?.lastSolved))) ? null : new Date(word(data?.lastSolved)),
    bio: word(data?.bio),
    interests: ids(data?.interests),
    createdAt: typeof created?.toDate === "function" ? created.toDate() : null,
  };
}
