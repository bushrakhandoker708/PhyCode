import Head from "next/head";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/Auth/AuthProvider";
import Navbar from "@/components/Navbar/Navbar";

export const QUIET = "inline-flex min-h-[44px] items-center rounded px-2 text-muted underline-offset-4 hover:text-link hover:underline disabled:opacity-40";
/** A decision of the learner. All answers of one question look alike, so the page gives nothing away. */
export const OPTION = "min-h-[48px] rounded border border-[#8D824F] bg-paper/80 px-4 py-2 text-left font-semibold leading-snug text-ink transition-colors hover:border-link hover:text-link disabled:opacity-50";

/** What a learner did in one investigation, kept in this browser for each account, so that it can be carried on later. */
export function useKept<T>(id: string, start: T, read: (saved: unknown) => T): [T, (change: (now: T) => T) => void, boolean] {
  const { user, loading } = useAuth();
  const owner = user?.uid ?? "guest";
  const [state, setState] = useState(start);
  const [ready, setReady] = useState(false);
  const how = useRef(read);
  useEffect(() => {
    if (loading) return;
    let saved: unknown = null;
    try {
      saved = JSON.parse(localStorage.getItem(`phycode-investigation-v1:${owner}:${id}`) ?? "null");
    } catch {}
    setState(how.current(saved));
    setReady(true);
  }, [owner, loading, id]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(`phycode-investigation-v1:${owner}:${id}`, JSON.stringify(state));
    } catch {} // Blocked storage: the investigation works until the page closes.
  }, [state, ready, owner, id]);
  const change = useCallback((edit: (now: T) => T) => setState(edit), []);
  return [state, change, ready];
}

/**
 * While the learner talks with Phi, a phone shows only the experiment and the talk: the menus step aside (globals.css), and the page keeps
 * the height that the keyboard leaves free, so that it covers neither the answer nor the field.
 */
export function useFocusRoom() {
  useEffect(() => {
    const root = document.documentElement;
    const view = window.visualViewport;
    root.toggleAttribute("data-asking", true);
    const fit = () => {
      if (!view || view.scale > 1.05) return; // Zoomed in by hand: leave everything where it is.
      root.style.setProperty("--ask-h", `${view.height}px`);
      root.style.setProperty("--ask-top", `${view.offsetTop}px`);
      root.toggleAttribute("data-typing", view.height < 480 && window.innerWidth < 1024 && document.activeElement?.tagName === "INPUT");
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      ["data-asking", "data-typing"].forEach((x) => root.removeAttribute(x));
      ["--ask-h", "--ask-top"].forEach((x) => root.style.removeProperty(x));
    };
  }, []);
}

/** The words beside the experiment, or below it on a phone. */
export const Side: React.FC<{ children: React.ReactNode; at: string }> = ({ children, at }) => {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => void box.current?.scrollTo(0, 0), [at]);
  return (
    <div className="flex min-h-0 flex-1 flex-col max-lg:justify-end lg:flex-row">
      <div ref={box} className="relative overflow-y-auto bg-[#0f110b]/[0.95] px-4 pb-24 pt-4 max-lg:h-[62%] max-lg:border-t max-lg:border-line sm:px-8 lg:w-[600px] lg:border-r lg:border-line" data-testid="seek-panel">{children}</div>
    </div>
  );
};

export interface Part {
  id: string;
  name: string;
}
/** One screen: the experiment fills it, and the words lie on it. Every part is open from the start. */
const Frame: React.FC<{ title: string; parts: Part[]; at: string; done: string[]; go: (id: string) => void; scene: React.ReactNode; /** The page keeps the height of the screen, and its panels scroll. */ still?: boolean; children: React.ReactNode }> = ({ title, parts, at, done, go, scene, still = false, children }) => {
  const nav = useRef<HTMLElement>(null);
  // On a phone the part that is open slides into view.
  useEffect(() => {
    const now = nav.current?.querySelector<HTMLElement>("[aria-current]");
    if (nav.current && now) nav.current.scrollLeft = now.offsetLeft + now.offsetWidth / 2 - nav.current.clientWidth / 2;
  }, [at]);
  return (
  <div className="min-h-screen">
    <Head>
      <title>{`${title} - PhyCode`}</title>
    </Head>
    <Navbar />
    <main className="night relative isolate flex flex-col overflow-hidden bg-[#04060a] text-ink" style={{ [at === parts[0].id && !still ? "minHeight" : "height"]: "max(600px, calc(100svh - 81px - var(--guide, 0px)))" }} data-testid="investigation" data-part={at} data-room>
      <div className="absolute inset-0 -z-10">{scene}</div>
      <nav ref={nav} data-bar aria-label="Parts of this investigation" className="relative z-10 flex shrink-0 items-center gap-x-1 overflow-x-auto bg-gradient-to-b from-[#04060a]/95 via-[#04060a]/70 to-transparent px-3 py-1 sm:px-8">
        <Link href="/learn" className={`${QUIET} mr-2 shrink-0`}>← Learn</Link>
        {parts.map((p, i) => (
          <button key={p.id} type="button" aria-current={p.id === at ? "step" : undefined} onClick={() => go(p.id)} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded px-2 text-muted hover:text-ink aria-[current]:text-link sm:px-3" data-testid={`part-${p.id}`}>
            <span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-full text-sm font-semibold ${done.includes(p.id) ? "bg-success text-onAction" : p.id === at ? "bg-action text-onAction" : "border border-current"}`}>{done.includes(p.id) ? "✓" : i + 1}</span>
            <span className={p.id === at ? "" : "max-md:sr-only"}>{p.name}</span>
            {done.includes(p.id) && <span className="sr-only">, done</span>}
          </button>
        ))}
      </nav>
      {children}
    </main>
  </div>
  );
};
export default Frame;
