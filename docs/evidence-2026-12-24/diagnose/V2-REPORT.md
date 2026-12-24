# Phi Diagnose v2: result against the rules fixed before training

24 Dec 2026. The rules are in [V2-PLAN.md](V2-PLAN.md), committed (317decb) before any new training example was written. All sentences are AI-written. No real student has been scored.

**What changed:** 306 new training examples (102 ideas in three languages), mostly answers that are off topic or contradict themselves, "any speed that works", and "which half to keep". The method, settings and asking rule are the same. 906 examples in all, `train2.json`.

## v1 and v2, as students get them

| Frozen set | v1 right | v2 right | v1 wrong step | v2 wrong step | v1 asked needlessly | v2 asked needlessly |
|---|---|---|---|---|---|---|
| **`benchmark2.json` (new)** | 120/210 (57%) | **142/210 (68%)** | 43 | **29** | 47 | 39 |
| `benchmark.json` | 132/180 | 136/180 | 31 | 21 | 17 | 23 |
| `uncertainty-test.json` | 54/61 | 54/61 | 7 | 6 | 0 | 1 |
| `sealed.json` | 67/80 | 70/80 | 6 | 4 | 7 | 6 |

All rules held, so v2 replaces v1.

## The four methods on the new set

| Method | Right | Macro F1 | Wrong step | Asked needlessly | English | Bengali | Banglish |
|---|---|---|---|---|---|---|---|
| Keywords | 84/210 (40.0%) | 0.36 | 115 | 11 | 30/70 | 26/70 | 28/70 |
| Run evidence only | 78/210 (37.1%) | 0.30 | 123 | 9 | 26/70 | 26/70 | 26/70 |
| Explanation only | 136/210 (64.8%) | 0.64 | 41 | 33 | 44/70 | 45/70 | 47/70 |
| **Combined (as shipped)** | **142/210 (67.6%)** | **0.68** | **29** | 39 | 47/70 | 48/70 | 47/70 |

Combined minus keywords: +27.6 points (95% range +15.2 to +40.0, drawing whole ideas). Combined minus explanation only: +2.9 points (+1.0 to +5.2), so the run's evidence now adds little.

## What got better and what got worse (right answers by step, new set)

| Step | v1 | v2 |
|---|---|---|
| energy | 12/30 | **11/30, worse** |
| objective | 20/36 | 28/36 |
| interval | 19/36 | 29/36 |
| stopping | 18/30 | **14/30, worse** |
| cost | 24/30 | 24/30 |
| clarify (ask a question) | 27/48 | 36/48 |

On the first benchmark energy fell from 29 to 23 of 30, stopping from 23 to 16 and cost from 26 to 23. v2 asks more often where v1 guessed.

## Limits

- The gain is probably too high. The same AI writer saw v1's misses on the first benchmark, wrote this test set, and then wrote the training examples. No training sentence is also in a benchmark, but the style is the same.
- The earlier 73% was v1 on an easier set. v1 gets 57% here. The two sets are not comparable, so 68% is not "worse than 73%".
- A word-based classifier cannot really understand a contradiction. It learned wordings that often come with one.
- `benchmark2.json` has now been seen. A v3 needs a new frozen set.

Run again: `npm run benchmark:diagnose`, and `node --no-warnings --experimental-strip-types tests/diagnose/versions.mjs` for v1 against v2.
