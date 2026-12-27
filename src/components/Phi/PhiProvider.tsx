import { useRouter } from "next/router";
import React, { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import { problem } from "@/problems/catalog";
import { recommend } from "@/problems/mistakes";
import { readProblems } from "@/problems/store";
import { signedIn } from "@/lib/judge0";
import { suggestions } from "@/learn/next";
import { questionById } from "@/learn/questions";
import { dayOf } from "@/learn/schedule";
import { isFound } from "@/phi/partner";
import { dueCards, markHelped, openMistakes, useLearn } from "@/learn/store";
import { actionById } from "@/phi/actions";
import { notice, type Ask, type Context, type Own, type Reply } from "@/phi/brain";
import { converse, NEW_TALK, type Depth, type Talk } from "@/phi/talk";
import { t, type Lang, type T } from "@/phi/words";
import { quillOn, type Look } from "@/phi/quill";
import { expect } from "@/phi/voice";

/** Holds what Phi sees and what was said. The panel and the small help buttons only draw this. */
export interface Settings {
  /** "auto" answers in the language of the question. */
  language: Lang | "auto";
  /** How deep the first answer goes. */
  depth: Depth;
  size: "full" | "small" | "hidden";
  /** Phi may speak first, after a failed test. */
  speaksFirst: boolean;
  /** Phi may use the student's own record and add to it. */
  personal: boolean;
  /** The AI model answers by itself when the lessons have nothing. Otherwise only after a press. */
  askAi: boolean;
  /** Phi's picture when the Quill flag is on: the bird, the bird standing still and never speaking first, or no picture. */
  look: Look;
}
const USUAL: Settings = { language: "auto", depth: "school", size: "full", speaksFirst: true, personal: true, askAi: false, look: "bird" };

export interface AiAnswer {
  text: string;
  conflict: boolean;
  facts: string[];
  sources: { title: string; href: string | null }[];
  model: string;
}
export type Entry = { id: number; from: "student"; text: string } | { id: number; from: "phi"; reply: Reply; ai?: AiAnswer; /** The failed AI request can be sent again. */ again?: number; vote?: "yes" | "no"; kept?: boolean; done?: boolean };
/** One talk with everything that belongs to it, so an older one can be opened again where it stopped. */
export interface Conversation {
  id: number;
  entries: Entry[];
  state: Talk;
}
interface Shelf {
  now: Conversation;
  old: Conversation[];
}
const fresh = (asked?: Talk["asked"]): Conversation => ({ id: Date.now(), entries: [], state: { ...NEW_TALK, asked, tongue: asked ?? "en" } });
type Part = keyof Omit<Context, "path" | "question">;
export interface Usage {
  ready: boolean;
  role: "guest" | "student";
  left: number;
  resetAt: number;
  /** The model runs on PhyCode's own computer, so no text goes to another company. */
  local?: boolean;
  model?: string;
}

interface Stable {
  /** A page tells Phi what it shows. An empty part takes it away again. */
  tell: (from: string, part: Partial<Context> | null) => void;
  ask: (ask: Ask, words?: string) => void;
  open: () => void;
  /** Opens the panel with the game, or closes the game again. Never on a page with an unanswered test question. */
  play: (on: boolean) => void;
}
interface State extends Stable {
  ready: boolean;
  isOpen: boolean;
  playing: boolean;
  close: () => void;
  settings: Settings;
  change: (part: Partial<Settings>) => void;
  talk: Entry[];
  forget: () => void;
  context: Context;
  seen: Partial<Context>;
  removed: Part[];
  toggle: (part: Part) => void;
  act: (id: string) => void;
  go: (href: string, target?: string) => void;
  /** A page that would be left with unfinished work. Waits for the student's yes. */
  leaving: { href: string; target?: string } | null;
  stay: () => void;
  hello: T | null;
  quietly: () => void;
  usage: Usage | null;
  askAi: (entry: number) => void;
  /** The answer that the AI model is working on. */
  thinking: number | null;
  stop: () => void;
  state: Talk;
  old: Conversation[];
  begin: () => void;
  reopen: (id: number) => void;
  mark: (entry: number, part: { vote?: "yes" | "no"; kept?: boolean; done?: boolean }) => void;
  keep: (entry: number) => void;
  online: boolean;
  answerQuiz: (entry: number) => void;
}

/** The one next step from the coding records comes first, the same one that the win panel, the home page and the Journal give. */
function withCode(own: Own, owner: string): Own {
  const data = readProblems(owner);
  const wrong = Object.values(data.mistakes ?? {}).map(({ id, what }) => ({ problem: id, title: problem(id)?.title ?? id, what }));
  const rec = recommend(data, (id) => problem(id)?.title);
  if (!rec) return { ...own, wrong };
  return { ...own, wrong, next: [{ title: problem(rec.target)?.title ?? rec.label, why: rec.text, href: rec.href }, ...own.next] };
}

const StableContext = createContext<Stable>({ tell: () => {}, ask: () => {}, open: () => {}, play: () => {} });
const StateContext = createContext<State | null>(null);
export const usePhi = () => useContext(StableContext);
export const usePhiState = () => useContext(StateContext)!;

/**
 * How Quill may appear here, for every page that draws it. Hidden: no bird at all (Phi made hidden, text only, or an unanswered question
 * that is a test). Quiet: the bird stands still and does not speak first. One setting for the whole site, kept on this device.
 */
export function useQuill() {
  const state = useContext(StateContext);
  const settings = state?.settings ?? USUAL;
  const testing = Boolean(state?.context.question?.exam && !state.context.question.answered);
  const on = quillOn();
  return {
    on,
    hidden: !on || settings.size === "hidden" || settings.look === "text" || testing,
    quiet: settings.look === "still" || !settings.speaksFirst,
    /** Phi may say a short line of its own beside an experiment. */
    remarks: settings.size !== "hidden" && settings.look !== "still" && settings.speaksFirst && !testing,
    textOnly: settings.look === "text",
    testing,
    set: (look: Look) => state?.change(look === "still" ? { look, speaksFirst: false } : { look }),
  };
}

/** Gives Phi the facts of the component that is on the page. `part` must be memoised. */
export function usePhiContext(part: Partial<Context> | null) {
  const { tell } = usePhi();
  const id = useId();
  useEffect(() => {
    tell(id, part);
    return () => tell(id, null);
  }, [id, part, tell]);
}

const settingsKey = (owner: string) => `phycode-phi-v1:${owner}`;
const talkKey = (owner: string) => `phycode-phi-talk:${owner}`;
const load = <V,>(store: () => Storage, key: string, usual: V): V => {
  try {
    return JSON.parse(store().getItem(key) ?? "null") ?? usual;
  } catch {
    return usual;
  }
};
const save = (store: () => Storage, key: string, value: unknown) => {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, JSON.stringify(value));
  } catch {} // Blocked storage. Phi works, and forgets on the next page load.
};
const local = () => localStorage;
const tab = () => sessionStorage;

const QUIET = 3 * 60_000;
const visible = (selector: string) => Array.from(document.querySelectorAll<HTMLElement>(selector)).find((node) => node.getClientRects().length > 0 && !node.closest("[data-phi=panel]"));

export const PhiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const { user, loading } = useAuth();
  const learn = useLearn();
  const { data, owner, updateMistake, teach, addCards, saveNote, answer: record } = learn;
  const [settings, setSettings] = useState<Settings>(USUAL);
  const [ready, setReady] = useState(false);
  const [isOpen, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shelf, setShelf] = useState<Shelf>(() => ({ now: fresh(), old: [] }));
  const held = useRef(shelf);
  const [parts, setParts] = useState<Record<string, Partial<Context>>>({});
  const [selection, setSelection] = useState("");
  const [removed, setRemoved] = useState<Part[]>([]);
  const [leaving, setLeaving] = useState<State["leaving"]>(null);
  const [hello, setHello] = useState<T | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [thinking, setThinking] = useState<number | null>(null);
  const running = useRef<AbortController | null>(null);
  const [online, setOnline] = useState(true);
  const target = useRef<string | null>(null);
  const spoke = useRef({ at: 0, about: new Set<string>() });
  const previous = useRef<string | null>(null);

  // Each student has their own settings and their own conversation.
  useEffect(() => {
    if (loading) return;
    if (previous.current && previous.current !== owner && previous.current !== "guest") save(tab, talkKey(previous.current), null);
    if (previous.current !== owner) {
      setOpen(false);
      setHello(null);
      setUsage(null);
      setSelection("");
    }
    previous.current = owner;
    running.current?.abort("left");
    const own: Settings = { ...USUAL, ...load(local, settingsKey(owner), {}) };
    setSettings(own);
    const saved = load<Shelf | null>(tab, talkKey(owner), null);
    held.current = saved?.now?.state && Array.isArray(saved.old) ? saved : { now: fresh(own.language === "bn" || own.language === "both" ? "bn" : undefined), old: [] };
    setShelf(held.current);
    setReady(true);
  }, [owner, loading]);
  /** Every change goes through here. The newest state is known at once, so two quick questions cannot lose each other. */
  const put = useCallback(
    (next: Shelf) => {
      held.current = next;
      save(tab, talkKey(owner), next);
      setShelf(next);
    },
    [owner]
  );
  const write = useCallback((edit: (old: Entry[]) => Entry[], state?: Talk) => put({ ...held.current, now: { ...held.current.now, entries: edit(held.current.now.entries).slice(-60), state: state ?? held.current.now.state } }), [put]);
  const talk = shelf.now.entries;
  const change = useCallback(
    (part: Partial<Settings>) => {
      const next = { ...settings, ...part };
      save(local, settingsKey(owner), next);
      setSettings(next);
      if (part.size && part.size !== "full") setOpen(false);
      if (part.language) write((old) => old, { ...held.current.now.state, asked: part.language === "auto" ? undefined : part.language === "en" ? "en" : "bn" });
    },
    [owner, settings, write]
  );

  const tell = useCallback((from: string, part: Partial<Context> | null) => {
    setParts((old) => {
      const { [from]: _, ...others } = old;
      return part ? { ...others, [from]: part } : others;
    });
  }, []);

  const path = router.asPath.split(/[?#]/)[0];
  useEffect(() => {
    setRemoved([]);
    setSelection("");
    setLeaving(null);
    setHello(null);
  }, [path]);

  useEffect(() => {
    const set = () => setOnline(navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => {
      window.removeEventListener("online", set);
      window.removeEventListener("offline", set);
    };
  }, []);

  // Text that the student marks on the page. Not code, forms, notes or Phi's own words.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const look = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const marked = document.getSelection();
        const text = marked?.toString().replace(/\s+/g, " ").trim() ?? "";
        const node = marked?.anchorNode;
        const element = node instanceof Element ? node : node?.parentElement;
        if (!element || element.closest("[data-phi=panel]")) return; // Typing to Phi keeps the marked text.
        const fits = text.length >= 3 && text.length <= 300 && element.closest("main") && !element.closest(".cm-editor, input, textarea, form, [data-private]");
        setSelection(fits ? text : "");
      }, 250);
    };
    document.addEventListener("selectionchange", look);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("selectionchange", look);
    };
  }, []);

  /** Everything that could be used, and then what the student left in. */
  const { seen, context } = useMemo(() => {
    const told = Object.values(parts);
    const questions = told.flatMap(({ question }) => (question ? [question] : []));
    const open = questions.filter(({ answered }) => !answered);
    const facts = [...told, { selection: selection || undefined }].flatMap((part) => Object.entries(part).filter(([name, value]) => value !== undefined && name !== "question"));
    const all = Object.fromEntries(facts) as Partial<Context>;
    const kept = Object.fromEntries(Object.entries(all).filter(([name]) => !removed.includes(name as Part)));
    // The subject has no box of its own. It goes when everything that came with it is taken away.
    if (kept.concept && told.filter((part) => part.concept).every((part) => { const others = Object.keys(part).filter((name) => name !== "concept" && name !== "question" && part[name as keyof typeof part] !== undefined); return others.length > 0 && others.every((name) => removed.includes(name as Part)); })) delete kept.concept;
    return { seen: all, context: { ...kept, path, question: open.find(({ exam }) => exam) ?? open[0] ?? questions[0] } as Context };
  }, [parts, selection, removed, path]);

  const own: Own | null = useMemo(
    () => (settings.personal && data ? { due: dueCards(data).length, open: openMistakes(data).map(({ title, concept }) => ({ title, concept })), next: suggestions(data).slice(0, 4).map(({ title, why, href }) => ({ title, why, href })), signedIn: Boolean(user) } : null),
    [data, settings.personal, user]
  );
  const mistake = context.code?.mistake;
  const level = data?.mistakes.find(({ id }) => id === mistake)?.help ?? 0;

  const now = useRef({ context, own, level, settings, usage, online, owner: user?.uid ?? "guest" });
  now.current = { context, own, level, settings, usage, online, owner: user?.uid ?? "guest" };
  const serial = useRef(Date.now());

  const point = useCallback((selector: string) => {
    const node = visible(selector);
    if (!node) return false;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" });
    node.classList.remove("phi-point");
    void node.offsetWidth; // Starts the mark again when the same place is shown twice.
    node.classList.add("phi-point");
    setTimeout(() => node.classList.remove("phi-point"), 6000);
    return true;
  }, []);

  const go = useCallback(
    (href: string, then?: string) => {
      if (!/^\/(?!\/)/.test(href)) return;
      target.current = then ?? null;
      setLeaving(null);
      if (window.matchMedia("(max-width: 1349px)").matches) setOpen(false);
      if (href.endsWith(".html")) window.location.assign(href);
      else router.push(href);
    },
    [router]
  );
  // After a page change the thing to point at appears a moment later.
  useEffect(() => {
    if (!target.current) return;
    let tries = 0;
    const timer = setInterval(() => {
      if (!target.current || point(target.current) || ++tries > 40) {
        target.current = null;
        clearInterval(timer);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [router.asPath, point]);

  const say = useCallback((reply: Reply) => write((old) => [...old, { id: ++serial.current, from: "phi", reply }]), [write]);

  const act = useCallback(
    (id: string) => {
      const action = actionById(id);
      if (!action) return; // Not in the list, so it does not happen.
      const here = !action.href || action.href.split("?")[0] === path;
      if (action.event && action.target && here) {
        // The page opens the part first; then Phi points at it.
        const [target, since] = [action.target, Date.now()];
        window.dispatchEvent(new Event(action.event));
        const timer = setInterval(() => {
          const found = point(target);
          if (!found && Date.now() - since < 3000) return;
          clearInterval(timer);
          if (!found) say({ intent: "find", mood: "awaiting", source: "guide", say: [action.missing!], options: [] });
          else if (window.matchMedia("(max-width: 1349px)").matches) setOpen(false);
        }, 150);
        return;
      }
      if (action.target && here) {
        if (point(action.target)) {
          if (window.matchMedia("(max-width: 1349px)").matches) setOpen(false);
          return;
        }
        return say({ intent: "find", mood: "awaiting", source: "guide", say: [action.missing ?? t("I cannot find it on this page.", "এই পাতায় এটা খুঁজে পাচ্ছি না।")], options: [] });
      }
      if (!action.href) return;
      if (now.current.context.unsaved) setLeaving({ href: action.href, target: action.target });
      else go(action.href, action.target);
    },
    [path, point, say, go]
  );

  const open = useCallback(() => {
    setHello(null);
    setOpen(true);
  }, []);

  const play = useCallback((on: boolean) => {
    setPlaying(on);
    if (!on) return;
    setHello(null);
    setOpen(true);
  }, []);
  // Another page, or a closed panel, ends the game.
  useEffect(() => setPlaying(false), [path]);
  const asking = useRef<(entry: number) => void>(() => {});
  const ask = useCallback(
    (asked: Ask, words?: string) => {
      const { context: seenNow, own: ownRecord, level: levelNow, settings: wish, usage: allowed, online: connected, owner: who } = now.current;
      const ownNow = ownRecord && withCode(ownRecord, who);
      const { entries, state: before } = held.current.now;
      const text = words ?? ("text" in asked ? asked.text : "");
      const last = entries.filter((entry) => entry.from === "phi" && !entry.ai).pop();
      const { reply, talk: after } = converse(asked, seenNow, ownNow, levelNow, { ...before, depth: wish.depth }, last?.from === "phi" ? last.reply : null);
      const id = (serial.current += 2);
      write((old) => [...old, ...(text ? [{ id: id - 1, from: "student" as const, text: text.slice(0, 1000) }] : []), { id, from: "phi", reply }], after);
      expect();
      setPlaying(false);
      open();
      // Somebody who writes Bengali, or asks for a language, gets it, whatever was chosen before.
      const follows = (wish.language === "en" && after.tongue === "bn") || (wish.language === "bn" && after.asked === "en");
      if (follows || after.depth !== wish.depth) change({ depth: after.depth, ...(follows ? { language: "auto" as const } : {}) });
      if (follows) write((old) => old, after);
      if (reply.helps) markHelped(reply.helps);
      if (reply.level && seenNow.code?.mistake && reply.level > levelNow && reply.topic === "code") updateMistake(seenNow.code.mistake, { help: reply.level });
      if (reply.taught && ownNow) teach({ ...reply.taught, day: dayOf(new Date()) });
      const written = reply.answered && questionById(reply.answered.question);
      if (written) record(written, reply.answered!.right);
      // Pointing on this page is part of the answer. On a smaller screen the panel would be in the way, so there it waits for a press.
      const shows = reply.act && actionById(reply.act)?.target;
      if (shows && window.matchMedia("(min-width: 1350px)").matches) requestAnimationFrame(() => point(shows));
      // While the launches still look for a number, a language model could simply say it.
      if (wish.askAi && reply.stuck && !(seenNow.seek && !isFound(seenNow.seek)) && allowed?.ready && allowed.left > 0 && connected && reply.intent !== "exam") asking.current(id);
    },
    [write, open, updateMistake, teach, point, change, record]
  );

  const mark: State["mark"] = useCallback((entry, part) => write((old) => old.map((item) => (item.id === entry && item.from === "phi" ? { ...item, ...part } : item))), [write]);
  /** The question card under an answer was used, so nothing waits for a typed answer any more. */
  const answerQuiz = useCallback((entry: number) => {
    const { state } = held.current.now;
    write((old) => old.map((item) => (item.id === entry && item.from === "phi" ? { ...item, done: true } : item)), state.doing?.kind === "quiz" ? { ...state, doing: null } : state);
  }, [write]);
  const keep = useCallback(
    (entry: number) => {
      const item = held.current.now.entries.find(({ id }) => id === entry);
      const what = item?.from === "phi" && !item.kept ? item.reply.keep : undefined;
      if (!what) return;
      if (what.kind === "card") addCards([{ id: what.id, source: "own", concept: what.concept, href: what.href, from: "Phi", front: what.front, back: what.back }]);
      else saveNote(what.where, what.href, what.text);
      mark(entry, { kept: true });
    },
    [addCards, saveNote, mark]
  );
  const shelve = () => (held.current.now.entries.length ? [held.current.now, ...held.current.old].slice(0, 6) : held.current.old);
  const begin = () => put({ now: fresh(settings.language === "bn" || settings.language === "both" ? "bn" : undefined), old: shelve() });
  const reopen = (id: number) => {
    const wanted = held.current.old.find((one) => one.id === id);
    if (wanted) put({ now: wanted, old: shelve().filter((one) => one.id !== id) });
  };

  // Phi speaks first only about a failed test, once for each mistake, and not more often than every three minutes.
  useEffect(() => {
    const about = context.code?.mistake;
    if (!about || isOpen || !settings.speaksFirst || settings.size !== "full" || spoke.current.about.has(about) || Date.now() - spoke.current.at < QUIET) return;
    const line = notice(context);
    if (!line) return;
    spoke.current.at = Date.now();
    spoke.current.about.add(about);
    setHello(line);
  }, [context, isOpen, settings]);
  useEffect(() => {
    if (hello && !context.code?.report?.diagnosis) setHello(null); // Repaired before they asked.
  }, [hello, context]);

  // Whether the AI model is there is only asked when the panel is open.
  const wantsUsage = (isOpen || path === "/phi") && !usage && online;
  useEffect(() => {
    if (!wantsUsage) return;
    let live = true;
    (async () => {
      const response = await fetch("/api/phi", { headers: await signedIn() }).catch(() => null);
      if (live && response?.ok) setUsage(await response.json());
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [wantsUsage]);

  const askAi = useCallback(
    async (about: number) => {
      const { context: c, settings: wish } = now.current;
      const { id: conversation, entries } = held.current.now;
      const at = entries.findIndex(({ id }) => id === about);
      const question = entries.slice(0, at + 1).filter((entry) => entry.from === "student").pop();
      const local = entries[at];
      if (!question || question.from !== "student" || local?.from !== "phi" || running.current) return;
      const control = new AbortController();
      running.current = control;
      setThinking(about);
      const id = `${question.id}-${Math.random().toString(36).slice(2, 10)}`;
      const language = wish.language === "auto" ? local.reply.tongue ?? "en" : wish.language;
      const voice = { tongue: local.reply.tongue, topic: local.reply.topic };
      let reply: Entry;
      const timer = setTimeout(() => control.abort("slow"), 60_000);
      try {
        const response = await fetch("/api/phi", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(await signedIn()) },
          body: JSON.stringify({ id, text: question.text, topic: local.reply.topic, language, depth: wish.depth, equation: c.equation, concept: c.concept, claim: c.claim?.id, code: c.code?.text.slice(0, 2000), selection: c.selection, exam: Boolean(c.question?.exam && !c.question.answered) }),
          signal: control.signal,
        });
        const body = await response.json();
        if (response.ok) {
          setUsage((old) => old && { ...old, left: body.left, resetAt: body.resetAt });
          reply = { id: ++serial.current, from: "phi", reply: { intent: "unknown", mood: body.unsure ? "uncertain" : "explaining", source: "ai", say: [], options: [], ...voice }, ai: { text: String(body.text), conflict: Boolean(body.conflict), facts: body.facts ?? [], sources: body.sources ?? [], model: String(body.model ?? "") } };
        } else {
          const daily = body.why === "day" || body.why === "budget";
          if (daily) setUsage((old) => old && { ...old, left: 0, resetAt: body.retryAt });
          const when = body.retryAt ? new Date(body.retryAt) : null;
          const clock = when?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
          const wait = when ? Math.max(1, Math.ceil((when.getTime() - Date.now()) / 1000)) : 0;
          const says = [
            response.status !== 429 ? t(body.error, "AI মডেল এখন উত্তর দিতে পারেনি। আমার নিজের ব্যাখ্যা আর পরীক্ষা আগের মতোই চলবে।")
            : daily ? t(body.error, "আজকের AI ব্যাখ্যা শেষ। তুমি এখনও পরীক্ষা করতে, সূত্র মেলাতে আর ভুলগুলো দেখতে পারো।")
            : t(body.error, "একটু তাড়াতাড়ি হয়ে গেছে। একটু পরে আবার জিজ্ঞেস করো।"),
            ...(response.status === 429 && clock ? [daily ? t(`You get new ones at ${clock}.`, `নতুন করে পাবে ${clock} এ।`) : t(`Try again in ${wait} seconds.`, `${wait} সেকেন্ড পরে চেষ্টা করো।`)] : []),
          ];
          reply = { id: ++serial.current, from: "phi", again: daily ? undefined : about, reply: { intent: "unknown", mood: response.status === 429 ? "limited" : "error", source: "offline", say: says, ...voice, options: [{ label: actionById("experiment")!.what, act: "experiment" }, { label: actionById("my-code")!.what, act: "my-code" }, { label: actionById("my-mistakes")!.what, act: "my-mistakes" }] } };
        }
      } catch {
        const stopped = control.signal.aborted && control.signal.reason !== "slow";
        reply = { id: ++serial.current, from: "phi", again: about, reply: { intent: "unknown", mood: stopped ? "idle" : "offline", source: "offline", ...voice, options: [], say: [stopped ? t("Stopped. The question may still count for today.", "থামালাম। প্রশ্নটা আজকের হিসাবে ধরা হতে পারে।") : t("The AI model cannot be reached now. My own explanations and the tests still work.", "AI মডেলের সঙ্গে এখন যোগাযোগ হচ্ছে না। আমার নিজের ব্যাখ্যা আর পরীক্ষা চলবে।")] } };
      }
      clearTimeout(timer);
      if (running.current === control) running.current = null;
      setThinking(null);
      // The answer goes under its own question, also when the student has asked something else in the meantime. It never changes the topic.
      const place = (one: Conversation): Conversation => {
        const start = one.entries.findIndex(({ id: old }) => old === about);
        if (one.id !== conversation || start < 0) return one;
        const next = one.entries.findIndex((entry, i) => i > start && entry.from === "student");
        const end = next < 0 ? one.entries.length : next;
        return { ...one, entries: [...one.entries.slice(0, end), reply, ...one.entries.slice(end)] };
      };
      if (control.signal.reason !== "left") put({ now: place(held.current.now), old: held.current.old.map(place) });
    },
    [put]
  );
  asking.current = askAi;

  const stable = useMemo<Stable>(() => ({ tell, ask, open, play }), [tell, ask, open, play]);
  const state: State = {
    ...stable, ready, isOpen, close: () => (setOpen(false), setPlaying(false)), playing: playing && !(context.question?.exam && !context.question.answered), settings, change, talk, context, seen, removed, act, leaving, hello, usage, thinking, online, askAi, mark, keep, begin, reopen,
    state: shelf.now.state, old: shelf.old,
    stop: () => running.current?.abort("stopped"),
    forget: () => put({ now: fresh(shelf.now.state.asked), old: [] }),
    toggle: (part) => setRemoved((old) => (old.includes(part) ? old.filter((item) => item !== part) : [...old, part])),
    // The yes to leaving goes past the question that asked for it.
    go: (href, then) => (context.unsaved && !leaving ? setLeaving({ href, target: then }) : go(href, then)),
    stay: () => setLeaving(null),
    quietly: () => setHello(null),
    answerQuiz,
  };
  return (
    <StableContext.Provider value={stable}>
      <StateContext.Provider value={state}>{children}</StateContext.Provider>
    </StableContext.Provider>
  );
};
