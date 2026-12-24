# Leakage audit of Phi Diagnose

24 December 2026. `tests/diagnose/audit.py` compares every test sentence with every training sentence of v3: exact, after normalising, by letters (cosine of letter groups, close from 0.75) and by meaning (multilingual E5-small, close from 0.95). Numbers: `leakage.json`.

| Set | Exact copies in training | Close by letters | Close by meaning |
|---|---|---|---|
| benchmark (180) | 0 | 1 | 7 |
| benchmark2 (210) | 0 | 1 | 11 |
| **benchmark3 (150), the test of v3** | **0** | 1 | 11 |
| dev3 (114) | 0 | 1 | 3 |
| uncertainty-dev (36) | 1 | 3 | 2 |
| uncertainty-test (61) | 1 | 2 | 1 |
| sealed (80) | 2 | 3 | 11 |

The exact copies are "ok", "lol" and "জানি না" (I don't know).

**Does it change the result?** 11 sentences of benchmark3 are close to a training sentence (`node tests/diagnose/near.mjs`):

| benchmark3 | Taught | Right when it taught |
|---|---|---|
| all 150 | 98 (65.3%) | 89 (90.8%) |
| without the 11 close ones | 89 of 139 (64.0%) | 80 (89.9%) |

So close copies explain about one point.

**What the audit cannot rule out.** Training and test sentences were written by the same kind of AI assistant, so they may share a style that real students do not have. Each idea stands three times, once per language: 150 sentences are 50 ideas. Inside the training set six pairs are close across groups, none with different labels. Overfitting has not been ruled out: see the grouped test.
