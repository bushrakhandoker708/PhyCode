/** Phi's way through the site for a beginner. It starts only when somebody asks for it, holds nobody back, and judges nothing. */
export interface GuideStep {
  id: "break" | "escape" | "rover" | "journal";
  name: string;
  href: string;
  /** What to do here, in Phi's words. */
  text: string;
  /** The same in a few words, for a phone. */
  brief: string;
  /** The same step for somebody with an account, whose home page has no rover. */
  own?: { href: string; text: string };
}
export const GUIDE: GuideStep[] = [
  { id: "break", name: "Break my algorithm", href: "/phi-investigates", text: "Press “Let Phi investigate”. What happens when the speed doubles?", brief: "What does Phi find?" },
  { id: "escape", name: "Escape Earth", href: "/investigate/escape-earth", text: "Now you test. Each launch rules out some of the speeds.", brief: "Find the slowest." },
  { id: "rover", name: "Rescue the rover", href: "/#rover", text: "Press “Drive both rovers”. Is the shortest way the cheapest?", brief: "Which way is cheaper?",
    own: { href: "/mission/last-signal", text: "Play two of the searches. Which way costs the least energy?" } },
  { id: "journal", name: "Your Journal", href: "/review", text: "What you start in an investigation is kept here for later.", brief: "Your work is here." },
];

const KEY = "phycode-guide-v1";
export const GUIDE_EVENT = "phycode-guide";

/** The step somebody is at, or null when the guide is off. */
export function readGuide(): number | null {
  try {
    const at = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Number.isInteger(at) && at >= 0 && at < GUIDE.length ? at : null;
  } catch {
    return null;
  }
}

let kept: number | null | undefined;
/** The step now. It is also right when the browser refuses storage. */
export const guideNow = () => (kept === undefined ? (kept = readGuide()) : kept);
export function setGuide(at: number | null) {
  kept = at;
  try {
    if (at === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, String(at));
  } catch {}
  window.dispatchEvent(new Event(GUIDE_EVENT));
}

/** The step that belongs to a page. The home page is one at its rover, and while the guide is there. */
export function stepFor(path: string, at: number): number | null {
  const clean = path.split(/[?#]/)[0].replace(/(.)\/$/, "$1");
  if (clean === "/") return path.endsWith("#rover") ? GUIDE.findIndex((s) => s.id === "rover") : GUIDE[at].id === "rover" ? at : null;
  const i = GUIDE.findIndex((s) => s.href === clean || s.own?.href === clean);
  return i < 0 ? null : i;
}
