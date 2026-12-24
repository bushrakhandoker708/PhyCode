import { useEffect, useState, type RefObject } from "react";

const CONTROLS = "a[href], button, input, select, textarea, summary, label, [role=button], [role=slider], [role=tab]";
const ROOM = 6;
const STEP = 12;

/**
 * Keeps Phi's floating button off the controls of the page. Its usual place is looked at after scrolling, resizing and every now and then,
 * because a button can appear without either. If a control lies there, Phi moves straight up to the first free place; if there is none, it tucks into the edge.
 */
export function useClear(ref: RefObject<HTMLElement>, on: boolean): { up: number; tucked: boolean } {
  const [place, setPlace] = useState({ up: 0, tucked: false });
  useEffect(() => {
    if (!on) return;
    const free = (left: number, top: number, right: number, bottom: number) => {
      // Controls here are at least 44 px, so nine points across the button cannot miss one.
      for (const x of [left - ROOM, (left + right) / 2, right])
        for (const y of [top - ROOM, (top + bottom) / 2, bottom + ROOM])
          for (const one of document.elementsFromPoint(Math.min(x, innerWidth - 1), Math.min(y, innerHeight - 1)))
            if (!one.closest("[data-phi=dock]") && one.closest(CONTROLS)) return false;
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
  }, [ref, on]);
  return place;
}
