import { collection, getDocsFromServer, orderBy, query } from "firebase/firestore";
import { firestore } from "@/firebase/firebase";

// Shape of the "topics" collection:
// topic > subtopics > subsubtopics > files. The app reads every level as one kind of node.

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";
export const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];

export interface TopicNode {
  title: string;
  /** Empty when the stored item has no slug. Such an item has no page to open. */
  slug: string;
  githubPath?: string;
  youtubePath?: string;
  hasContent?: boolean;
  children?: TopicNode[];
}

export interface Topic extends TopicNode {
  id: string;
  difficulty: Difficulty;
  estHours: number;
  blurb: string;
  serial: number;
}

export interface Article extends TopicNode {
  content: unknown[];
}

export const REPO_URL = "https://github.com/Bushraabir/Data-Structure-And-Algorithm";

/** Lessons that ship with the app and open without the database. */
export const LOCAL_LESSONS: Record<string, string> = {
  "topic/introduction/whyDsa": "/dsa/topic/introduction/whyDsa",
  "topic/introduction/problemSolvingApproach": "/dsa/topic/introduction/problemSolvingApproach",
  "topic/introduction/setup": "/dsa/topic/introduction/setup",
  "topic/basic-syntax/input-output": "/dsa/topic/Basic-Syntax-and-fundamentals/inputOutput",
  "topic/basic-syntax/conditionals": "/dsa/topic/Basic-Syntax-and-fundamentals/ifElseConditionals",
};

type Raw = Record<string, unknown>;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
// Some stored topics hold a single item where a list is expected.
const list = (value: unknown): Raw[] =>
  (Array.isArray(value) ? value : value && typeof value === "object" ? [value] : []).filter(
    (item): item is Raw => Boolean(item) && typeof item === "object"
  );

const rawChildren = (raw: Raw) => [...list(raw.subtopics), ...list(raw.subsubtopics), ...list(raw.files)];

function parseNode(raw: Raw): TopicNode {
  const children = rawChildren(raw).map(parseNode);
  return {
    title: text(raw.title) || "Untitled",
    slug: text(raw.slug),
    githubPath: text(raw.githubPath),
    youtubePath: text(raw.youtubePath),
    hasContent: Array.isArray(raw.content) && raw.content.length > 0,
    ...(children.length ? { children } : {}),
  };
}

export function parseTopic(id: string, raw: Raw): Topic {
  const difficulty = text(raw.difficulty) as Difficulty;
  return {
    ...parseNode(raw),
    id,
    slug: text(raw.slug) || id,
    difficulty: DIFFICULTIES.includes(difficulty) ? difficulty : "Beginner",
    estHours: typeof raw.estHours === "number" && raw.estHours > 0 ? raw.estHours : 0,
    blurb: text(raw.blurb),
    serial: typeof raw.serial === "number" ? raw.serial : 999,
  };
}

async function readTopics() {
  if (!firestore) throw { code: "not-configured" };
  // Asks the server. getDocs would answer "no topics" from an empty cache when the network fails.
  return (await getDocsFromServer(query(collection(firestore, "topics"), orderBy("serial", "asc")))).docs;
}

export async function loadTopics(): Promise<Topic[]> {
  return (await readTopics()).map((doc) => parseTopic(doc.id, doc.data()));
}

export interface ArticleResult {
  article: Article;
  prev: { slug: string; title: string } | null;
  next: { slug: string; title: string } | null;
}

/** Finds one article, with its neighbours among the articles that can be read. Null if there is none. */
export async function loadArticle(slug: string): Promise<ArticleResult | null> {
  const flat: Raw[] = [];
  const walk = (raw: Raw) => {
    flat.push(raw);
    rawChildren(raw).forEach(walk);
  };
  (await readTopics()).forEach((doc) => walk({ ...doc.data(), slug: text(doc.data().slug) || doc.id }));

  const found = flat.find((raw) => text(raw.slug) === slug);
  if (!found) return null;
  const node = parseNode(found);
  if (node.children && !node.hasContent) return null; // A heading in the roadmap, not an article.
  const readable = flat.filter((raw) => raw === found || (text(raw.slug) && Array.isArray(raw.content) && raw.content.length > 0));
  const at = readable.indexOf(found);
  const link = (raw?: Raw) => (raw ? { slug: text(raw.slug), title: text(raw.title) || "Untitled" } : null);
  return {
    article: { ...node, content: Array.isArray(found.content) ? found.content : [] },
    prev: link(readable[at - 1]),
    next: link(readable[at + 1]),
  };
}

export const githubUrl = (path?: string) =>
  path?.trim() ? `${REPO_URL}/tree/main/${path.trim().split("/").map(encodeURIComponent).join("/")}` : null;

/** Only a full YouTube address can be opened. Older entries hold a label such as "intro-video". */
export const youtubeUrl = (path?: string) =>
  path && /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(path.trim()) ? path.trim() : null;

/** Where a roadmap item leads. Null when it has no page. */
export const nodeHref = (node: TopicNode) =>
  !node.slug ? null : !node.hasContent && LOCAL_LESSONS[node.slug] ? LOCAL_LESSONS[node.slug] : `/dsa/article/${node.slug.split("/").map(encodeURIComponent).join("/")}`;
