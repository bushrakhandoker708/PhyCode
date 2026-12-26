import { useEffect, useState, type RefObject } from "react";

const CONTROLS = "a[href], button, input, select, textarea, summary, label, [role=button], [role=slider], [role=tab]";
const WORDS = "p, h1, h2, h3, h4, li, td, th, dt, dd, code, pre, figcaption";
const ROOM = 6;
const STEP = 12;

/** Is there really a line of text at this point, and not only the empty end of a paragraph? */
function reads(one: Element, x: number, y: number) {
  const words = one.closest(WORDS);
  if (!words) return false;
  const range = document.createRange();
  range.selectNodeContents(words);
  return Array.from(range.getClientRects()).some((r) => r.width > 2 && x > r.left - ROOM && x < r.right + ROOM && y > r.top && y < r.bottom);
}

/**
 * Keeps Phi's floating button off the controls of the page. Its usual place is looked at after scrolling, resizing and every now and then,
 * because a button can appear without either. If a control lies there, Phi moves straight up to the first free place; if there is none, it tucks into the edge.
 */
export function useClear(ref: RefObject<HTMLElement>, on: boolean, /** Keep off the text as well. */ text = false): { up: number; tucked: boolean } {
  const [place, setPlace] = useState({ up: 0, tucked: false });
  useEffect(() => {
    if (!on) return;
    const free = (left: number, top: number, right: number, bottom: number) => {
      // Close enough together that no control and no line of text fits between two points.
      const points = (from: number, to: number, step: number) => Array.from({ length: Math.ceil((to - from) / step) + 1 }, (_, i) => Math.min(to, from + i * step));
      for (const x of points(left - ROOM, right, 34))
        for (const y of points(top - ROOM, bottom + ROOM, text ? 18 : 34))
          for (const one of document.elementsFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1)))
            if (!one.closest("[data-phi=dock]") && (one.closest(CONTROLS) || (text && reads(one, x, y)))) return false;
      return true;
    };
    const look = () => {
      const node = ref.current;
      if (!node || document.hidden) return;
      // It must not run away from a mouse that is about to press it.
      if (matchMedia("(hover: hover)").matches && node.matches(":hover")) return;
      const { offsetWidth: w, offsetHeight: h } = node;
      const holder = node.closest<HTMLElement>("[data-phi=dock]") ?? node;
      const style = getComputedStyle(holder);
      // Where it would stand without being moved.
      const bottom = innerHeight - parseFloat(style.bottom);
      const atLeft = style.left !== "auto" && parseFloat(style.left) < innerWidth / 2;
      const left = atLeft ? parseFloat(style.left) : document.documentElement.clientWidth - parseFloat(style.right) - w;
      let next = { up: 0, tucked: true };
      for (let up = 0; up <= innerHeight * 0.6; up += STEP)
        if (free(left, bottom - up - h, left + w, bottom - up)) {
          next = { up, tucked: false };
          break;
        }
      setPlace((old) => (old.up === next.up && old.tucked === next.tucked ? old : next));
    };
    let timer: ReturnType<typeof setTimeout>;
    const settle = () => {
      clearTimeout(timer);
      timer = setTimeout(look, 180);
    };
    settle();
    const now = setInterval(look, 800);
    window.addEventListener("scroll", settle, { passive: true, capture: true });
    window.addEventListener("resize", settle);
    return () => {
      clearTimeout(timer);
      clearInterval(now);
      window.removeEventListener("scroll", settle, { capture: true });
      window.removeEventListener("resize", settle);
    };
  }, [ref, on, text]);
  return place;
}
