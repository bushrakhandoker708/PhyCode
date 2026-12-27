# Model card: Misconception Detective

24 Dec 2026. A student's Python function gives a wrong answer. What is behind it, and what should happen next?

**In the app:** physics in code, rules, and a search that chooses the next test and the next question. **No trained model.** Phi does not name the mistake by itself. The small models and Gemma are experiments and stay out.

How it works, with a diagram: [DETECTIVE_ARCHITECTURE.md](DETECTIVE_ARCHITECTURE.md). Why the first models failed: [DETECTIVE_AUDIT.md](DETECTIVE_AUDIT.md).

**Versions:** test 2 scored the search of commit `bd75358`, test 3 of `0ed2e6e`, test 4 of `583d2f5`, which is the present one. None of them is on the live site yet, there the older rules work. All facts on one page: [PHI_FACTS.md](PHI_FACTS.md).

## The first three tests, each scored once after it was frozen

"Right" counts programs with exactly one mistake. "Wrong cause" counts every program for which a cause was pointed at that does not fit the label, also programs that fit no kind.

| Test | Way | Right | Useful question | Wrong cause | Right programs accused |
|---|---|---|---|---|---|
| 1. 114 programs by the assistant | rules | 63 of 89 (71%) | 0 | 13 of 101 | 0 of 13 |
| 2. 285 programs, 170 by Gemma | rules | 53 of 103 (51%) | 0 | 39 of 183 | 0 of 102 |
| | search | **83 of 103 (81%)** | 2 | **15 of 183** | 0 of 102 |
| 3. 138 programs, all by Gemma | rules | **24 of 34 (71%)** | 0 | 32 of 82 | 0 of 56 |
| | search | 15 of 34 (44%) | 3 | **7 of 82** | 0 of 56 |

Tests 1, 2 and 3 use different programs. Do not compare the rows of one test with another as if something had improved.

## The decision

Five pass marks were written down before tests 2 and 3. The search had to meet all of them to name causes in place of the rules.

| Pass mark | Test 2 | Test 3 |
|---|---|---|
| 1. No right program accused | met | met |
| 2. Where it names one kind, it is right in at least 90% | **missed**, 83 of 94 (88%) | **missed**, 15 of 17 (88%) |
| 3. Points at a wrong cause less often than the rules | met, p < 0.001 | met, p < 0.001 |
| 4. Right or useful more often than the rules, p < 0.05 | met, p < 0.001 | **missed**, 6 programs only the search, 11 only the rules, p = 0.33 |
| 5. Names a kind for "no kind" programs no more often | met, 8 against 20 | met, 5 against 28 |

After test 2 the engine was changed to repair mark 2. That made it more careful: it no longer names a bare factor when nothing in the code explains it. In test 3 this cost more than it gave. We did not change it again to score better.

So Phi does what the tests support. It measures, it chooses the test on which the possible causes differ most, and it offers what fits **as a question** with "None of these". This way of asking has not been tested with students.

## Test 4, after a repair

25 Dec 2026. 132 new programs by Gemma, three problems that the engine had never seen, four pass marks written before the repair, scored once. It counts where each way points: a question with the true kind in it counts as right. So do not compare it with the table above.

| Way | Pointed right | Pointed wrong | Silent on a mistake | Right programs accused |
|---|---|---|---|---|
| rules | 21 of 35 | 20 | 9 | 0 of 56 |
| search | 25 of 35 | **4** | 9 | 0 of 56 |

Met: accuses no right program, points wrong less often (p = 0.00014), offers 1.67 kinds per question. **Missed:** points right more often (p = 0.42). So the claim is "about as good at pointing, far fewer wrong pointers", and no more. Every miss: `docs/evidence-2026-12-24/detective/v4/first-score.md`.

## Trained models

Five simple models, trained on 440 wrong programs written by an AI, each with numbers from the run, from the code, or both. With a whole problem left out of training, the best was logistic regression on both: 68% right, macro F1 0.62.

| On programs with one mistake | Test 2 | Test 3 |
|---|---|---|
| Logistic regression, both | 49 of 103 | 12 of 34 |
| Best model in that test | 58 of 103 (SVM, both) | 22 of 34 (SVM, run) |
| Search helped by logistic regression: programs without a kind that got one | 45 of 64 | 36 of 46 |

A model that always answers is right more often and also gives every program without a kind a wrong cause. That is why none is used. SVM margins are not shown as probabilities anywhere.

The first comparison, with a text model, a hybrid and Gemma 4 on test 1: small model reading the code 8 of 89, reading the run 47, rules then model 68, Gemma reading the code 46, Gemma with measurements 58, rules then Gemma 72. The last one never said "I do not know", and gave 7 of 12 programs without a kind a cause.

## Where the search fails

- **A missing number that nothing in the code explains** (test 3: 7 of 13 factors not known). It stays silent.
- **Special cases** (5 of 6 not known), such as a search that stops at 1,000 m/s.
- **Units that look like a number**, such as °F for °C.
- **Confused programs.** A mix of errors can give the numbers of a cause by chance (5 of 46 in test 3).
- Every miss is listed in `docs/evidence-2026-12-24/detective/v2/first-score.md` and `v3/first-score.md`.

## Limits

- **No program came from a student.** Nothing here shows how it does in a class, or that anybody learns more.
- The assistant that built the search also labelled the programs. Nobody checked the labels.
- Test 3 is small: 34 programs with one mistake, 13 of them a wrong factor.
- Gemma often wrote another mistake than the one it was asked for (the label matched in 15 of 90 programs, then 14 of 82).
- Tests 1 to 3 have been seen. A further change needs a new test.
- Formula problems only, with English names.

## Run it again

```
node --no-warnings --experimental-strip-types tests/investigator.mjs
node --no-warnings --experimental-strip-types tests/detective-eval/v2/check.mjs v3/frozen.txt
node --no-warnings --experimental-strip-types tests/detective-eval/v2/score.mjs docs/evidence-2026-12-24/detective/v3/shares.json out.json v3/frozen.txt
node --no-warnings --experimental-strip-types tests/detective-eval/v2/score.mjs docs/evidence-2026-12-24/detective/v2/shares.json out.json v2/part-a.txt,v2/part-b.txt
```

The third command gives test 3 again. The last one runs today's engine on test 2, so its numbers differ from the table: the engine of that score is commit `bd75358`. Training: `tests/detective-eval/v2/make-features.mjs`, `models.py`, `predict.py`. Pass marks: `tests/detective-eval/v2/PROTOCOL.md`, `v3/PROTOCOL.md`. The first comparison: `tests/detective-eval/README.md`.
