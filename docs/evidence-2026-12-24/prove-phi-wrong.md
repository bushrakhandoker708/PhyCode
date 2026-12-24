# "Can you prove Phi wrong?": how well are explanations read?

24 Dec 2026. Escape speed, braking and energy. Phi reads these with **fixed rules, not a trained model**. Phi Diagnose is trained only on the Escape search code, so it is not used for braking or energy.

Each set has 24 good and 24 wrong or empty explanations in English, Bengali and Banglish, all AI-written.

| | Good ones accepted | Wrong ones accepted |
|---|---|---|
| First rules, set 1 (frozen before the first run) | **5/24** | 0/24 |
| Wider rules, set 1 (used for the repair) | 24/24 | 0/24 |
| Wider rules, set 2 (committed before the repair, run once) | 23/24 | 0/24 |

**Read the last line with care.** The same writer made set 2 and then the wider rules, so the real rate is probably lower. The first line shows what happens with wording the rules have not met. The page therefore says that Phi can miss a good answer, and always offers the full answer.

A proof needs three things: two of the student's own runs where only one input changed, a reason, and a corrected claim. The experiments are calculated from forces and agree with the mission's escape speeds within 0.001%.

`node --no-warnings --experimental-strip-types tests/prove-set.mjs` (add `2` for the second set, `--misses` to list misses) and `tests/prove.mjs`.
