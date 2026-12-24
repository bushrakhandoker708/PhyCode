# Search test

- `dev.txt`: 31 practice questions. Look at them while building.
- The frozen test: 154 questions, written on 24 Dec 2026 before the search or its index existed. 121 on things PhyCode covers or was asked to cover (plain and informal English, typing mistakes, Bengali, Banglish, equations, code, unseen paraphrases), 16 on everyday science that may not be covered, 17 that PhyCode can't answer, some of them traps that share a word with a subject.
- The frozen questions stay out of the repository until they have been scored once. SHA-256 of the file: `a8e1f7deb9623c10a39c7042647d200ed0eac4ebca2f2b5afbd6cee2dbab612f`.
- Every question was written by an AI, not by a student. The results say how the search does on these questions, not how it does for real users.
- `score.mjs` counts: right first result, right result in the top three, honest "no answer", and misleading answers (shown as the answer, but on another subject).

## Result: scored once, on commit 9456dc2 (24 Dec 2026)

| | Result |
|---|---|
| Right answer shown first, as the answer | 36 of 121 |
| Right subject at the top of the list, answer or not | 72 of 121 |
| Right subject in the top three | 91 of 121 |
| Misleading: shown as the answer, wrong subject | 3 of 121 |
| Everyday science without an entry: honest "no answer" | 16 of 16 |
| Cannot be answered, some of them traps: honest "no answer" | 17 of 17 |

The search is honest and too careful: in 82 of 121 questions it says that it has no answer, although the right subject was at the top of the list in 36 of them. Weakest are new wordings (3 of 10 at the top). `test.txt` is in the repository now and has been seen, so a changed search needs new questions for a fair number.

## The second frozen set

The result above is the **"before" number**. For the final score there are 132 new questions (104 core, 12 everyday science, 16 that cannot be answered), written on 24 Dec 2026 after the first scoring. They are kept out of the repository until they are scored once. SHA-256: `e1f7d6be0f02678f21724d05c5dabe227c70c2906c9b294915cc5be80cf7dde5`. The writer had read the search code and the first set's misses, so the two sets are alike but not equally hard: compare the two numbers with care. No question of the second set is in the first or in `dev.txt`.

## After the first version

| File | Use |
|---|---|
| `dev.txt`, `dev-gemma.txt`, `dev-near.txt` | development; the second is by Gemma, the third holds questions that only share a word with a subject |
| `test.txt` | first frozen set, a regression set now |
| `test2.txt` | second frozen set, scored once on a474d16. By the author of the search, so not independent |
| `final-gemma.txt` | by Gemma, scored once on a474d16 |
| `last-gemma.txt` | by Gemma, scored once on e27bc6f: **the current result** |

`npm run test:search` checks the search. All results: `docs/evidence-2026-12-24/search/REPORT.md`. The next change needs new questions, best from real people.
