import React from "react";

const letters = (text: string) => (typeof Intl !== "undefined" && "Segmenter" in Intl ? Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment) : Array.from(text));

// Width of a letter in our heading font, in em, a little on the wide side.
const WIDTHS: [RegExp, number][] = [
  [new RegExp("[\\u1100-\\u11ff\\u2e80-\\u9fff\\uac00-\\ud7af\\uf900-\\ufaff\\uff00-\\uffef]|\\p{Extended_Pictographic}", "u"), 1.08],
  [/[mwMWQO@%&]/, 0.92],
  [new RegExp("[\\p{Lu}\\d_]", "u"), 0.62],
  [/[a-z.,' -]/, 0.45],
];
const widthOf = (letter: string) => WIDTHS.find(([kind]) => kind.test(letter))?.[1] ?? 0.6;

const LINE = 24; // the longest piece that still reads well on one line of a phone

/** Cuts a very long word near the middle: after a mark like _ or a digit if there is one there, else into equal parts. */
function cut(word: string): string[] {
  const all = letters(word);
  if (all.length <= LINE) return [word];
  const middle = all.length / 2;
  const marks = all.map((letter, i) => (/[_.\-\d]/.test(letter) && !/\d/.test(all[i + 1] ?? "") ? i + 1 : 0)).filter((i) => Math.abs(i - middle) <= all.length / 5);
  const at = marks.sort((x, y) => Math.abs(x - middle) - Math.abs(y - middle))[0] ?? Math.ceil(middle);
  return [...cut(all.slice(0, at).join("")), ...cut(all.slice(at).join(""))];
}

/** Pieces that must stay whole. A very short last word stays with the word before it, so no line ends with one lonely letter. */
export function namePieces(name: string): string[][] {
  const words = name.trim().split(/\s+/).reduce<string[]>((all, word) => {
    if (all.length && letters(word).length < 3 && letters(all[all.length - 1]).length < 14) all[all.length - 1] += `\u00a0${word}`;
    else all.push(word);
    return all;
  }, []);
  return words.map(cut);
}

/** A student's name in a heading. It shrinks to fit its column, from the width of its longest piece. The column needs `[container-type:inline-size]`. */
const FittedName: React.FC<{ name: string }> = ({ name }) => {
  const words = namePieces(name);
  const widest = Math.max(1, ...words.flat().map((piece) => letters(piece).reduce((sum, letter) => sum + widthOf(letter), 0)));
  return (
    <span className="block leading-none [text-wrap:balance]" style={{ fontSize: `min(1em, ${(100 / widest).toFixed(2)}cqi)` }}>
      {words.map((pieces, i) => (
        <React.Fragment key={i}>
          {i > 0 && " "}
          {pieces.map((piece, j) => (
            <React.Fragment key={j}>
              {j > 0 && <wbr />}
              <span className="whitespace-nowrap">{piece}</span>
            </React.Fragment>
          ))}
        </React.Fragment>
      ))}
    </span>
  );
};

export default FittedName;
