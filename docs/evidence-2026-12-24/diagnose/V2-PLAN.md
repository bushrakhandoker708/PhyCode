# Phi Diagnose v2: what was decided before any training

Written on 24 Dec 2026, before a new training example existed and before any method was run on `tests/diagnose/benchmark2.json`.

- **Why:** on the first benchmark, model v1 gave a step to most answers that contradict themselves or are off topic, read "any speed that works" as physics, and often asked when a student was unsure which half to keep.
- **Test set:** `benchmark2.json`, 70 ideas in three languages (210 sentences), frozen with this file. Scored once per model, v1 and v2.
- **Change allowed:** new training examples only. Same method, same settings, same rule for asking.
- **v2 replaces v1 only if all of these hold:**
  1. more right answers than v1 on `benchmark2.json`;
  2. not more wrong steps than v1 there;
  3. on the older sets (`benchmark.json`, `sealed.json`, `uncertainty-test.json`) it loses at most two answers on each.
- **Known weakness:** the same AI writer made this test set and will write the new training examples. A gain here can be too high. Only answers from real students can settle it.
- If v2 fails a rule, v1 stays and the failure is reported.
