# Phi Diagnose: first comparison, 23 Dec 2026

The question: when a student's mission code fails and they say what they were thinking, which of six teaching steps should Phi take? The steps are physics idea (energy), task goal (objective), which half to keep (interval), when to stop (stopping), efficiency (cost), and ask a question (clarify). Every method may only choose a step that the failed run allows.

## The most important limit

**The same author wrote the training data and the test set.** Both were written by the developer with AI help (Claude) on the same day. The test set was frozen in commit `cc45d54` before any training data existed, but a classifier can still learn that author's phrasing. So the small classifiers' scores below are probably too high, and Gemma, which saw no training data, is probably treated unfairly. Nothing here is from real students. Explanations written by real people go in `tests/diagnose/real/` and will be scored once, after they are frozen.

## Data

- Sealed test set: `tests/diagnose/sealed.json`, 40 pairs (80 explanations): 54 English, 13 Bengali, 13 Banglish. Each pair shares one failed run and needs two different steps.
- Training set: `tests/diagnose/train.json`, 600 synthetic examples in 200 groups. Each group says one thing in English, Bengali and Banglish. Cross-validation keeps a group together, so a translation never helps to score its own original.
- The 24 pairs of the first mentor run (`tests/mentor-cases.json`) are now regression cases, not evidence.

## Results on the sealed set (first and only run)

| Method | Right | Macro F1 | Pairs right | English | Bengali | Banglish | Time per item | Size |
|---|---|---|---|---|---|---|---|---|
| Word matching (the product today without a model) | 51/80 | 0.63 | 14/40 | 37/54 | 5/13 | 9/13 | under 1 ms | none |
| Run evidence only (most common step for the finding) | 37/80 | 0.39 | 0/40 | 22/54 | 7/13 | 8/13 | none | none |
| TF-IDF + logistic regression, text only | 72/80 | 0.91 | 33/40 | 51/54 | 11/13 | 10/13 | 0.1 ms | 758 KB |
| TF-IDF + logistic regression, text + run evidence | 71/80 | 0.87 | 32/40 | 47/54 | 13/13 | 11/13 | 0.1 ms | 758 KB |
| **TF-IDF + linear SVM, text + run evidence** | **74/80** | **0.92** | **35/40** | 50/54 | 13/13 | 11/13 | 0.1 ms | 758 KB |
| Multilingual E5 small (8-bit) + logistic regression | 72/80 | 0.89 | 33/40 | 48/54 | 12/13 | 12/13 | 6.8 ms | 118 MB |
| Gemma 4 E4B on this computer, step only, JSON schema | 63/80 | 0.81 | 25/40 | 43/54 | 12/13 | 8/13 | 792 ms median | 6.1 GB |
| Classifier when sure (0.6, fixed before the run), Gemma otherwise | 73/80 | 0.91 | 35/40 | 50/54 | 12/13 | 11/13 | | |

Gemma answered in the required JSON shape every time, and none of its replies broke a rule in this run. Its main weakness: it asked a question (clarify) 11 times when the student had said enough, mostly about which half to keep (7) and when to stop (4). The SVM's errors were spread out, with no class below 0.85 F1.

Grouped 5-fold cross-validation on the training set, used only while building: logistic regression text only 0.78, text + evidence 0.73, SVM 0.76, E5 0.80. These are lower than the sealed scores, which fits the warning above.

Full numbers, per-step F1 and confusion matrices: `comparison.json`. Raw Gemma and word-matching outputs: `gemma-sealed.json`. E5 predictions: `e5-sealed.json`.

## What changed in the product

- Gemma's choice of step is now judged apart from its words. Ollama must answer in a JSON shape whose step can only be one the run allows. If only the words break a rule, the step still counts and the panel says the words are Phi's written guidance.
- The first mentor run (18 of 24 pairs) stays the reported result. The four replies it threw away had the right step; counting them now would be a recount, not a new result.

## Decision (updated 23 Dec, afternoon)

The owner approved putting the classifier in the product as an experimental part, before real students' words are scored. It is now Phi Diagnose, described below. The earlier decision follows, kept as it was written.

## Phi Diagnose in the browser

- **What ships:** `public/models/phi-diagnose-v1.json`, made by `tests/diagnose/export.py` from `train.json` only (600 synthetic rows, sha256 in the file). 1.67 MB, 0.42 MB compressed. `npm run train:diagnose` retrains, exports and checks parity in one command.
- **Text only, chosen by cross-validation on the training set:** grouped 5-fold accuracy 0.777 for text only and 0.763 for text plus the run's finding. The tie-break was set to favour text only. This does not show that either is better in general: on the sealed set both scored 74 of 80 before.
- **The run still counts:** the step is always one the run's finding allows (the same table as the product), so a student is never sent to a step that does not fit their code.
- **Not sure:** the cut-off on the gap between the two best steps was also chosen by training cross-validation. It came out at 0, so the model never abstains on its own. Two fixed rules, separate from the model, ask a question instead: fewer than three words (the model is not run), and no word the model knows. Neither changes the sealed score (74 of 80 with and without).
- **Same answers as Python:** `npm run test:diagnose` scores the 80 sealed and 34 hard cases (Bengali, Banglish, emoji, empty, very long) in JavaScript. Every pick matches, and the largest score difference is 4e-15. The word pattern copies Python's `\w`, which splits Bengali words at vowel signs.
- **Speed:** under 0.1 ms per answer in Node, 5 to 7 ms in a browser including the first call. Loaded once per page.
- **Margins, not probabilities:** no percentage is shown.
- **Hard wordings** (`hard-wordings.txt`, 15 written after the model was frozen, not used to tune anything): Bengali and Banglish explanations got the right step; vague, off-topic and emoji text got a question; the single word "low" got "when to stop" (now caught by the three-word rule); explanations that mix two ideas get one of them, with a small gap. That last one is a known limit.
- **What it is not:** not a chat model. It chooses one of six teaching steps. The words come from Phi's written text, or from Gemma on the owner's computer when it is running. The panel says which.
- **Data:** only `train.json` was used to fit. The sealed set was scored once. Real participants' words (`tests/diagnose/real/`) are never trained on and are not in the public repository.

## Earlier decision

The classifier is **not in the product yet**. On this set it beats word matching by 23 explanations and Gemma by 11, but the set shares its author with the training data. The plan is to score it on real people's explanations first. If it still clearly beats word matching there, the TF-IDF + SVM model (under 1 MB, runs in the browser, no server and no cost) replaces word matching as Phi's choice when no AI model is connected, which is the case on the public site.

## Outside datasets checked

- ProgFeed (umass-ml4ed/progFeed-dataset-public), CC BY 4.0: real students' Python submissions with feedback written by an LLM. It has no labels for student misconceptions or for teaching steps, and no physics. Not used.
- MathDial (eth-nlped/mathdial, arXiv:2305.14536), CC BY 4.0: 2,861 maths tutoring dialogues with tags such as probing, focus, telling. None maps to these six steps, and it is maths word problems, not search or physics. Not used. Forcing either in would add unrelated data.

## Not done

SetFit was skipped to save time for the public beta work. The E5 model ran from a scratch folder through transformers.js and is not part of the project.

## When Phi Diagnose asks instead of choosing (23 Dec, evening)

**Rule.** Phi asks a question instead of choosing a step when the answer has fewer than three words, has no word the model knows, gives no step a clear score (best teaching step below −0.45), or has two parts that each point clearly to a different step (each part's best step above 0.1 and 0.3 ahead of the next). For two ideas, the question names both. No score is changed: the trained model is the same file.

**How the numbers were chosen.** 61 new test sentences were written and committed first (`tests/diagnose/uncertainty-test.json`, commit bc724d7; the commit message says 62, the file has 61). Then 36 separate development sentences were written (`uncertainty-dev.json`) and the three numbers were picked on those only. The test file was measured once after the rule was committed. A bug in splitting at joining words was fixed afterwards; the test result was the same before and after the fix. All these sentences are synthetic: written by the developer with AI help, not by students.

**Results on the 61 frozen test sentences** (`node --no-warnings --experimental-strip-types tests/diagnose-uncertainty.mjs test`):

| Rule | Clear answers (32): right | wrong step | asked needlessly | Answers that need a question (29): asked | diagnosed anyway |
|---|---|---|---|---|---|
| Before (model margin, unknown words, page's 3-word check) | 32 | 0 | 0 | 17 | 12 |
| Now | 32 | 0 | 0 | 22 | 7 |

"Diagnosed anyway" means Phi gave a step that the answer does not support: these are unsupported picks, and 7 remain.

By kind, now: clear English 15/15, broken English 6/6, Bengali 5/5, Banglish 6/6, single word 7/7, two words 1/1, irrelevant 6/8, vague 4/5, mixed ideas 4/6 (before: 0/6), contradictory 0/2. It still misses both contradictory answers and two off-topic sentences ("My cat sat on the keyboard…", "I like football more than physics.").

**Cost on the sealed 80** (not used to choose anything): the model alone picks the right step for 74 of 80. What students actually get, with the asking rule: 67 right, 7 asked a question although the answer had a clear step (6 by the two-ideas rule, 1 by the weak-score rule), 6 wrong. So the rule trades about one needless question in eleven clear answers for fewer confident picks on mixed answers.

**Human results.** None yet. No real student explanations have been collected; `tests/diagnose/real/` is empty and kept out of Git. Human and synthetic results will be reported separately.
