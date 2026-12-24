# AI evaluation

24 Dec 2026. Reports behind this page: `docs/evidence-2026-12-24/diagnose/`.

## Results that may be quoted

| Test | Result | Read it like this |
|---|---|---|
| v3 on `benchmark3` (150) | taught in 98, right in 89; asked in 52 | the current result |
| v1 against v2 on `benchmark2` (210) | 120 right, then 142 right; 37 repaired, 15 broken (McNemar p = 0.003) | an improvement on the same sentences. Do not compare with the row above: another set |
| v2 against v3 on `benchmark3` | 113 right, then 119 right; 7 repaired, 1 broken. 95% range of the net gain: 1 to 12 | a small step |

## Harder checks

- Close copies: without 11 test sentences that are close to training, v3 is right in 80 of 89 (`LEAKAGE_AUDIT.md`).
- Whole ideas held back, no asking: 74% on unseen ideas against 100% on its own training sentences (`GENERALISATION.md`). It overfits, and the frozen test is probably easier than new ideas.

## What went wrong, and is not hidden

- 22 of the 52 questions v3 asked were not needed.
- Energy (16 of 24) and stopping (16 of 27) are the weakest.
- When Phi names two reasons, the right one was among them in 18 of 22 cases with v3, and 25 of 27 with v2. v3 is not better here.
- On `benchmark2` v3 is right in 120 of 147 cases it teaches (82%), below the aim of 85%.
- v2 was worse than v1 on energy and stopping.
- Contradictions are still often read as one clear reason.
- What the run adds to the words was small with v2: 2.9 points.

The sorted mistakes are in `MISSES-V1.md` (48) and `MISSES-V2.md` (68).

## People

No real student has been measured. So there is no result on learning, and none may be claimed.

## Phi's conversations and the search

Phi's conversations are rules. `npm run test:talk` runs 284 written conversations; all pass, and none was written by a student. The search, on 170 new questions written by an AI: right subject shown as the answer in 124 (73%), in the top three in 166 (98%), misleading in 2; all 36 questions it does not cover got an honest no. The target of 80% was missed. How it was built and what weakens the numbers: `docs/evidence-2026-12-24/search/REPORT.md`.

## Misconception Detective

Rules only, a small model, a hybrid and Gemma on 114 frozen programs written by an AI: the rules in the app name the right kind in 63 of 89 (71%), 35 of 35 on ideas they know and 20 of 38 on new ones, and accuse none of 13 right programs. The hybrid reached 68 (76%) and is not used, because its extra guesses were right only 5 times in 10. All results, failures and commands: [DETECTIVE_MODEL_CARD.md](DETECTIVE_MODEL_CARD.md).

## Run it again

`npm run test:diagnose`, `npm run benchmark:diagnose`, `node --no-warnings --experimental-strip-types tests/diagnose/selective.mjs`
