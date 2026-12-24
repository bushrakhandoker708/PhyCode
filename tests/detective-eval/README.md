# Which way finds the wrong idea in a program?

Three ways are compared on whole Python programs: **rules only** (the Misconception Detective as committed in 0917ecb), **model only**
(a small trained classifier that reads the code) and **hybrid** (rules first, then the model, otherwise "I do not know").

## The frozen test: `frozen.txt`, 114 programs

Frozen on 24 December 2026, before any model was trained and before any of the three ways was run on it.
`frozen.sha256` is its fingerprint. The file is never edited after this commit; corrections would go into a new file.

| Group | Programs | What it is |
|---|---|---|
| known | 35 | a wrong idea the rules know, written in another structure: loops, helpers, energy or time arguments |
| new | 38 | the same kinds of mistakes, but ones that nobody wrote down for the rules or the training |
| transfer | 16 | three problems that no rule list and no training program covers |
| unknown | 12 | wrong in a way that fits none of the eight kinds: the right behaviour is "I do not know" |
| valid | 13 | right, but unusual: the right behaviour is to accuse nobody |

- **Who wrote it:** an AI assistant, by hand. These are **synthetic** programs, not student work. The same assistant wrote the rules, so the
  test is separate from the training but not independent of the author.
- **Labels:** the kind of mistake was chosen by the author. `check.mjs` only proves that right programs are right and wrong ones are wrong.
- **Language:** the programs are Python with English names, so this test says nothing about Bengali or Banglish. Student sentences in the three
  languages are tested in `tests/diagnose`.
