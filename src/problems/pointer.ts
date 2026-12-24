import { readFunction } from "../learn/expr.ts";
import type { Finding } from "./detective.ts";
import { META } from "./detective.ts";

/**
 * The place in the student's code that computes the answer, for a highlight beside a replay. Only for functions made of simple lines.
 * `parts` marks each use of the input whose effect differs most from the physics. That is measured. Which part is wrong is not claimed.
 */
export interface Place {
  /** Line number in the source, from 1. */
  line: number;
  /** The line as the student wrote it. */
  text: string;
  /** Start and end of the expression inside `text`. */
  from: number;
  to: number;
  parts: { from: number; to: number }[];
  /** The input that `parts` marks, in words. */
  input: string | null;
}
export function placeOf(id: string, source: string, found: Pick<Finding, "series">): Place | null {
  try {
    const code = source.replace(/\r/g, ""), { params, text: value } = readFunction(code.trim());
    // The reader counts without empty lines at the top and may be told the head's line, so the line is looked up in the source itself.
    const lines = code.split("\n"), at = lines.findIndex((l) => /\breturn\b/.test(l) && l.replace(/#.*/, "").includes(value));
    if (at < 0) return null;
    const text = lines[at], from = text.indexOf(value, text.indexOf("return") + 6), to = from + value.length;
    const arg = found.series?.arg ?? null, name = arg === null ? null : params[arg];
    const parts = name ? Array.from(text.matchAll(new RegExp(`(?<![\\w.])${name}(?!\\w)`, "g"))).map((m) => ({ from: m.index!, to: m.index! + name.length })).filter((x) => x.from >= from && x.to <= to) : [];
    return { line: at + 1, text, from, to, parts, input: arg === null ? null : META[id]?.inputs[arg]?.name ?? null };
  } catch {
    return null;
  }
}
