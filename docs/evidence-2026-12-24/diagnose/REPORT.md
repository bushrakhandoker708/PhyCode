# Does the run plus the student's words beat either alone? Four-way benchmark, 24 Dec 2026

**Question.** Can combining what a program did with what the student says about it improve automatic choice of help? Phi picks one of six teaching steps for a failed binary search in Escape from Earth.

**Not real students.** All 180 sentences were written by an AI assistant (Claude), and so were the labels. Human explanations are scored apart with `tests/diagnose/human.mjs` and never mixed in.

## The test set

`tests/diagnose/benchmark.json`: 60 ideas, 10 for each step, each written in English, Bengali and Banglish (Bengali in Latin letters). It was committed (d8a9901) before any method was run on it. The session that wrote it had seen only the first lines of the training file and part of the older sealed set, and no sentence is in an older file.

## Results of the first run (model v1, the one in the product on 24 Dec)

| Method | What it sees | Right | Macro F1 | Wrong step given | Asked a question | Asked needlessly | English | Bengali | Banglish |
|---|---|---|---|---|---|---|---|---|---|
| Keywords | words, and the steps the run allows | 85/180 (47.2%) | 0.43 | 91 (50.6%) | 7 (3.9%) | 4 | 28/60 | 26/60 | 31/60 |
| Run evidence only | the run | 78/180 (43.3%) | 0.35 | 99 (55.0%) | 6 (3.3%) | 3 | 26/60 | 26/60 | 26/60 |
| Explanation only | the words | 114/180 (63.3%) | 0.63 | 55 (30.6%) | 27 (15.0%) | 11 | 37/60 | 35/60 | 42/60 |
| **Combined (Phi as shipped)** | both | **132/180 (73.3%)** | **0.73** | **31 (17.2%)** | 36 (20.0%) | 17 | 43/60 | 44/60 | 45/60 |

- Combined minus explanation only: +10.0 points (95% range +5.6 to +15.0, drawing whole ideas).
- Combined minus keywords: +26.1 points (+11.1 to +40.0). Combined minus run only: +30.0 points (+13.3 to +45.6).
- Without the rule that makes Phi ask when unsure: 136/180 right, but 36 wrong steps instead of 31.

Recall by step:

| Method | energy | objective | interval | stopping | cost | clarify |
|---|---|---|---|---|---|---|
| Keywords | 0.20 | 0.43 | 0.57 | 0.53 | 1.00 | 0.10 |
| Run evidence only | 0.00 | 0.40 | 0.20 | 0.90 | 1.00 | 0.10 |
| Explanation only | 0.83 | 0.40 | 0.60 | 0.57 | 0.87 | 0.53 |
| Combined | 0.97 | 0.57 | 0.60 | 0.77 | 0.87 | 0.63 |

Combined, confusion matrix (rows are the right step, columns the chosen one):

| | energy | objective | interval | stopping | cost | clarify |
|---|---|---|---|---|---|---|
| energy | 29 | 1 | 0 | 0 | 0 | 0 |
| objective | 7 | 17 | 1 | 0 | 0 | 5 |
| interval | 3 | 1 | 18 | 1 | 1 | 6 |
| stopping | 0 | 1 | 1 | 23 | 0 | 5 |
| cost | 3 | 0 | 0 | 0 | 26 | 1 |
| clarify | 4 | 3 | 1 | 2 | 1 | 19 |

Every method takes well under a millisecond per sentence in Node. Times, picks for every sentence and per-language matrices are in `benchmark-v1.json`.

## What this shows and what it does not

- **The older numbers were too high.** On the 80 sealed sentences of 23 Dec the product got 67 right (84%) and the model alone 74 (92%). Those shared an author and a day with the training data. On this set it is 73%. **Use 73%, not 92%.**
- "Combined" is the same trained model as "explanation only". The run adds one thing: it rules out steps that do not fit what the code did. So the +10 points measure that rule, not a second trained model.
- The label is always a step the run allows, because a tutor would not teach a step that does not fit the code. This helps every method that sees the run. Part of the +10 follows from that choice.
- Weakest: "any speed that works is enough" (objective) is often read as physics, and "which half to keep" (interval) often gets a question. Answers that contradict themselves are nearly always given a step when Phi should ask.
- The three languages say the same ideas, so 180 sentences are 60 independent cases, not 180.

## Run it again

`npm run benchmark:diagnose -- --set=benchmark --model=1`
