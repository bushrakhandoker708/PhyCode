/**
 * Plain words for the Python mistakes beginners make most: a line not indented inside the function, a missing colon,
 * an unclosed bracket, an unknown name, and a function that returns nothing. Each is named only when the code itself shows it;
 * otherwise the page says only where Python stopped. Python's own message is always kept, in small text.
 */
export interface Explained {
  /** What to do, in plain words. */
  say: string;
  /** The line to highlight, counting from 1. */
  line?: number;
}

const BLOCK = /^\s*(def|if|elif|else|for|while|try|except|finally|with)\b/;
const indentOf = (s: string) => /^[ \t]*/.exec(s)![0].replace(/\t/g, "    ").length;

export function explainError(source: string, error: string, line?: number): Explained {
  const lines = source.replace(/\r/g, "").split("\n");
  const at = line && line >= 1 && line <= lines.length ? line : undefined;
  const text = at ? lines[at - 1] : "";
  const name = /NameError: name '?(\w+)'? is not defined/.exec(error)?.[1];
  if (name) return { line: at, say: `Line ${at ?? "?"} uses ${name}, but nothing called ${name} exists yet. Check its spelling, or give it a value on an earlier line.` };
  if (/TimeLimitError/.test(error)) return { line: at, say: `Line ${at ?? "?"} was still running when the time ran out. The answer may be right, but for this many inputs the method does too much work. Look for a way that checks far fewer values for each one.` };
  if (/ZeroDivisionError/.test(error)) return { line: at, say: `Line ${at ?? "?"} divides by zero for this test. Check what the divisor is when the inputs are this small, and handle that case first.` };
  if (/TypeError: 'NoneType'/.test(error)) return { line: at, say: `Line ${at ?? "?"} works on a value that is None, usually a function result with no return.` };
  if (/EOF in multi-line|unexpected EOF/i.test(error)) {
    let depth = 0;
    let open = 0;
    lines.forEach((l, k) => {
      for (const ch of l.replace(/#.*/, "")) {
        if ("([{".includes(ch)) depth === 0 && (open = k + 1), depth++;
        if (")]}".includes(ch)) depth--;
      }
    });
    if (depth > 0) return { line: open, say: `A bracket opened on line ${open} is never closed. Count the ( and ) on that line.` };
    return { say: "Python reached the end of your code in the middle of a line. Look for a bracket or quote that is never closed." };
  }
  if (at && /SyntaxError|IndentationError|bad input|unindent|indent/i.test(error)) {
    // Which block is this line inside? The nearest earlier line that opens one (ends with a colon).
    let opener = -1;
    for (let k = at - 2; k >= 0; k--) {
      if (!lines[k].trim() || lines[k].trim().startsWith("#")) continue;
      if (lines[k].trimEnd().endsWith(":")) opener = k;
      break;
    }
    if (opener >= 0 && text.trim() && indentOf(text) <= indentOf(lines[opener])) {
      const want = indentOf(lines[opener]) + 4;
      return { line: at, say: `Line ${at} needs ${want} spaces at the start, because it is inside the ${lines[opener].trim().split(/\s|\(/)[0]} block that line ${opener + 1} opens.` };
    }
    // A line that opens a block but has no colon: Python often notices only on the next line.
    for (const k of [at - 1, at - 2]) {
      const t = lines[k]?.replace(/#.*/, "").trimEnd();
      if (t && BLOCK.test(t) && !t.endsWith(":")) return { line: k + 1, say: `Line ${k + 1} starts a block with ${t.trim().split(/\s/)[0]}, so it must end with a colon (:).` };
    }
    // Brackets opened before this point and not yet closed.
    let depth = 0;
    let open = 0;
    for (let k = 0; k < at; k++)
      for (const ch of lines[k].replace(/#.*/, "")) {
        if ("([{".includes(ch)) depth === 0 && (open = k + 1), depth++;
        if (")]}".includes(ch)) depth--;
      }
    if (depth > 0) return { line: open, say: `A bracket opened on line ${open} is never closed. Count the ( and ) on that line.` };
    if (depth < 0) return { line: at, say: `Line ${at} closes a bracket that was never opened.` };
    if (opener < 0 && indentOf(text) > 0 && at > 1) {
      const prev = lines.slice(0, at - 1).reverse().find((l) => l.trim());
      if (prev !== undefined && indentOf(text) > indentOf(prev)) return { line: at, say: `Line ${at} has more spaces at the start than the line before it, but nothing above opens a block. Line it up with line ${lines.lastIndexOf(prev) + 1}.` };
    }
    return { line: at, say: `Python could not read line ${at}. Look for a missing bracket, colon or quote on it, or on the line before.` };
  }
  return { line: at, say: at ? `Python stopped on line ${at}.` : "Python stopped before it could finish." };
}

/** A function that ran but returned None: it never reached a return with a value. */
export const NO_RETURN = "Your function finished without returning a value, so Python gave None. Make sure every way through it ends with return and the answer.";
