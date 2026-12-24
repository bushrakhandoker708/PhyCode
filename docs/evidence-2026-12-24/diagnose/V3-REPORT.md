# Phi Diagnose v3: result

24 Dec 2026. The rules were written first, in [V3-PLAN.md](V3-PLAN.md). The model and its asking rule were committed (`a9ed751`) before `benchmark3.json` was scored, and it was scored once.

| On `benchmark3.json`, 150 sentences | Keywords | v2 | v3 |
|---|---|---|---|
| Right when it taught | 51/133 (38.3%) | 85/95 (89.5%) | **89/98 (90.8%)** |
| Coverage: how often it taught | 133/150 (88.7%) | 95/150 (63.3%) | **98/150 (65.3%)** |
| Clarification rate | 17/150 (11.3%) | 55/150 (36.7%) | 52/150 (34.7%) |
| Wrong teaching step, of all | 82/150 (54.7%) | 10/150 (6.7%) | **9/150 (6.0%)** |
| Right overall | 58/150 (38.7%) | 113/150 (75.3%) | **119/150 (79.3%)** |
| Questions that were not needed | 10 | 27 | 22 |

**All three rules hold, so v3 is in use.** The aim of 85% right among the cases it teaches is reached on this set.

## Read this before quoting it

- **The step from v2 to v3 is small:** 7 sentences repaired, 1 broken. When whole ideas are drawn again, the net gain is between 1 and 12 sentences in 95% of the draws.
- **v2 also reached 85% here.** On the older `benchmark2.json` it reached 78.5%. So part of the good number is that this set is easier for both models.
- On `benchmark2.json` v3 is right in 120 of 147 cases it teaches (81.6%), below the aim. That set is not a fair test of v3, because its mistakes were known when v3's training examples were written.
- The same AI wrote the tests and the training examples. No real student has been measured.

## Did offering two reasons help?

When Phi asks, it now names its two most likely reasons.

| Of the 117 sentences that have a teaching step | v2 | v3 |
|---|---|---|
| Phi taught the right step | 85 | 89 |
| Phi asked, and the right reason was one of the two | 25 of 27 | 18 of 22 |
| Together: the most a student could reach by picking correctly | 110 | 107 |

So the two reasons are worth offering, but **v3 is not better than v2 at this part**. The last line assumes that every student picks the right reason. That has not been tested.

## What was changed

- 70 more ideas in three languages for training (210 sentences), mostly energy and stopping. Now 1,116 sentences in 372 groups.
- The asking rule was chosen on `dev3.json` (114 sentences): there it is right in 64 of 74 cases it teaches (86.5%).
- Short maths answers such as `low=mid` are read. A single word still gets a question.
- Weakest now: energy 16 of 24, stopping 16 of 27. "The gap was tiny, no, the gap was huge" is still read as one clear reason in all three languages.

Files: `benchmark3-selective.json`, `benchmark3-v3.json`. Commands: `node --no-warnings --experimental-strip-types tests/diagnose/selective.mjs` and `npm run benchmark:diagnose`.
