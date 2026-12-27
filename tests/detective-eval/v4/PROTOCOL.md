# Protocol for the fourth test

Written on 24 December 2026, before the engine is changed and before a program of this test exists.

**Why.** On the third test the search was right on 15 of 34 programs with one mistake, the older rules on 24. Most of the difference is silence: for 7 wrong factors and 5 special cases the search said nothing, although the run shows something certain ("always 1.5 times larger", "right in all but one case").

**What changes in the engine.** Two things that are measured now lead to a question instead of "not known":
1. The answer is always the same number of times too large or too small, and no cause explains it: Phi asks for the number.
2. No cause fits, and the program is wrong only where the physics says "not possible", or in at most 15% of the cases: Phi asks about that case.
Nothing else changes. Phi still does not name a mistake.

**What is compared.** The app only asks, so what counts is where it points. A program counts as *pointed right* if the kind that is named, or one of the kinds in the question, is in the label. The rules point at one kind.

**The programs.** Gemma 4 writes them with new random numbers, for the eight problems and three new ones that the engine has never seen: a lens, a round road and a falling object at its final speed. The same rules leave programs out. The assistant labels them by reading, after the engine is committed and before it runs on them, by the same definitions as before.

**Pass marks**, all needed to say "better than the rules":
1. No right program is accused.
2. It points right on more programs with a mistake than the rules (exact McNemar, p < 0.05).
3. It points wrong on fewer programs than the rules (exact McNemar, p < 0.05), programs of no kind included.
4. A question offers at most two kinds on average, so that it cannot win by offering everything.

If mark 2 is missed but the difference is not against the search, the result is "as good at pointing, fewer wrong pointers". The result decides only what we may say. The app keeps asking in every case.

**Before the score (25 December 2026).** Gemma wrote 176 programs for 187 requests. 44 were left out by the same rules: 17 without the function, 12 with a syntax error, 9 copies, 5 that always stop with an error and 1 that did not end. 132 stay: 56 right and 76 wrong. The assistant labelled the wrong ones by reading them, after the last change to the engine and before the engine or the rules ran on them. 33 have one mistake, 2 have two, and 41 fit no kind: a stray amount that is added, a rough simulation, or more than two mistakes. Only 17 of the 76 contain the mistake that Gemma was asked for. No second reader has checked the labels. The single mistakes are few, so a real difference can stay hidden.
