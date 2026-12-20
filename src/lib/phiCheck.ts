/** One text of PhyCode that was sent along with a question. */
export interface Passage {
  title: string;
  href: string | null;
  text: string;
}

/** What the student may see: no links the model made up, no source numbers that are not in the list, and the used sources in order. */
export function checked(raw: string, passages: Passage[]) {
  const unsure = /^\W*UNSURE\b/.test(raw);
  const used: number[] = [];
  const text = raw
    .replace(/^\W*UNSURE\b[\s:.,-]*/, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\bhttps?:\/\/\S+/g, "")
    .replace(/\s?\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\]/g, (_, numbers: string) => {
      const good = numbers.split(",").map(Number).filter((n) => n >= 1 && n <= passages.length);
      good.forEach((n) => used.includes(n) || used.push(n));
      return good.length ? ` ${good.map((n) => `[${used.indexOf(n) + 1}]`).join("")}` : "";
    })
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/\*\*(\S[^*]*)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .trim();
  return { text, unsure, sources: used.map((n) => ({ title: passages[n - 1].title, href: passages[n - 1].href })) };
}
