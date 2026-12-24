# Phi Diagnose v3 and the asking rule: what was decided before any training

Written on 24 Dec 2026, before a v3 training example or the development set existed, and before any method was run on `tests/diagnose/benchmark3.json`.

- **Why:** v2 misses 68 of 210 ([MISSES-V2.md](MISSES-V2.md)). It is weakest on energy (11 of 30) and on when to stop (14 of 30). When it teaches, it is right in 78.5%. The aim is 85%.
- **Test set:** `benchmark3.json`, 50 ideas in three languages, 150 sentences. It holds short maths answers such as `low = mid`, which v2 refuses to read. Scored once for v2 as shipped, once for the final v3.
- **Changes allowed:** new training examples, mostly energy and stopping; the numbers of the asking rule; reading short answers. The numbers are chosen on a separate development set, `dev3.json`, as the ones that teach most often while at least 85% of what Phi teaches there is right.
- **v3 replaces v2 only if all of these hold on `benchmark3.json`:**
  1. it is right more often than v2 among the cases where it teaches;
  2. it gives fewer or as many wrong teaching steps;
  3. overall it is right at least as often.
- The 85% aim is reported as reached only if v3 reaches it on `benchmark3.json`, together with how often it teaches.
- **When Phi asks**, it will offer the two most likely reasons. How often the right one is among them is measured too. That is not a teaching success: it assumes that a student picks correctly.
- **Known weakness:** the same AI writer made the tests and the training examples. Only answers from real students can settle it.
- If v3 fails a rule, v2 stays and the failure is reported.
