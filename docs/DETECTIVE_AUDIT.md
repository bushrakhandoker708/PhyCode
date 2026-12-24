# Audit: seven ways to find the wrong idea in a program

24 Dec 2026. This looks back at the first test (114 programs, `tests/detective-eval/frozen.txt`). Neither the programs nor their results were changed.

**Do the numbers hold?** Yes. The saved model gives the same answer again for all 114 programs, and the counts in `docs/evidence-2026-12-24/detective/` match the raw answers. One list of failures in the first model card was wrong and was corrected: 7 units, 4 missing parts, 2 special cases, and 4 of 12 programs that fit no kind.

## Why the model that reads the code got only 9%

| What we checked | What we found |
|---|---|
| Its limit for answering | This is the main reason. The limit was meant to give 85% right answers on problems it had not trained on. It never got there, so the limit ended up so high that the model answered only 13 of 89 times. 8 were right. |
| Forced to answer | 38 of 89 (43%): 21 of 35 known mistakes, 12 of 38 new ones, 5 of 16 on other problems. So the 9% is mostly silence, but the model is weak without it too. |
| Right programs in training | It calls 19 wrong programs right, because they look like the right programs it was trained on. |
| New spellings | About 72% of the pieces of a test program were seen in training. The rest means nothing to the model. |
| Uneven classes | Training has 104 wrong powers and only 16 special cases. |
| Copies between training and test | No exact copy. 8 of 114 are at least 95% alike once names are removed, mostly next to right training programs. That could help or mislead the model. It cannot explain a low score. |

The text of a program is a poor clue: `0.5 * m * v` and `0.5 * m * v * v` look alike, and the same mistake can be written in many ways. What the program *answers* tells more, which is why the model that reads the run did better (47 of 89).

## What the other ways got wrong

- **Rules:** 11 wrong names. A changed unit looks like a constant factor, and a missing part looks like another kind.
- **Rules, then the small model:** 5 more right than the rules, 3 more wrong. When the model spoke after the rules were silent, it was right in 5 of 10 cases.
- **Gemma, reading code:** 32 wrong names, and it accused 8 of 13 right programs. With the measurements it still accused 9.
- **Rules, then Gemma:** the most right answers (72), with 17 wrong names and never a "do not know". For 7 of 12 programs that fit no kind it named one.

## Problems in the test itself

- **Labels with two meanings.** "Always 1,000 times too small" can be a unit or a factor. Numbers alone cannot decide it, so forcing one label rewards guessing. The new engine asks.
- **One author.** The same assistant wrote the programs, the labels and the rules.
- **No student.** Not one program comes from a real learner.

## What we did with it

1. Causes are now built from the equation of a problem, not from a list per problem.
2. When two causes give the same numbers, Phi asks the student.
3. When no cause fits, Phi says so.
4. New tests with pass marks that were written down first: `tests/detective-eval/v2/PROTOCOL.md` and `v3/PROTOCOL.md`.
