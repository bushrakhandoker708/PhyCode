# Dataset card: Phi Diagnose

**Every sentence here was written by an AI assistant, and so were the labels. None comes from a student.**

| File in `tests/diagnose` | Sentences | Use |
|---|---|---|
| `train3.json` | 1,116 in 372 groups | training of v3 |
| `dev3.json` | 114 | choosing when Phi asks |
| `benchmark3.json` | 150 | **the test of v3**, frozen before scoring, scored once |
| `benchmark2.json` | 210 | the test of v2. Its mistakes were studied afterwards, so it is no fair test of v3 |
| `benchmark.json` | 180 | the test of v1, seen since then |
| `uncertainty-test.json`, `sealed.json` | 61, and 40 pairs (80) | older tests |

- Languages: English, Bengali, and Bengali in Latin letters. The benchmarks hold each idea once in each language, so 150 sentences are only 50 separate ideas.
- Labels: energy, objective, interval, stopping, cost, clarify.
- The build script stops when a sentence of a test is also in an older file. Close copies still exist: 11 of the 150 in `benchmark3` (`docs/evidence-2026-12-24/diagnose/LEAKAGE_AUDIT.md`). Three tiny answers such as "ok" are exact copies in the older tests.
- Known doubts: 10 of the 68 mistakes of v2 have a label that can be argued about. The labels were left as they were.

## Real students

Real answers are kept out of Git and out of training. They are labelled and frozen before scoring, and reported apart (`tests/diagnose/human.mjs`). There are none yet.
