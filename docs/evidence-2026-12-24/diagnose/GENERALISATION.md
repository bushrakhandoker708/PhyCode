# Grouped test, calibration and models compared

24 December 2026. `tests/diagnose/research.py`, about two minutes. Nested cross-validation on the 1,116 training sentences: 5 folds, 3 seeds, settings chosen inside each fold. An idea and its translations stay together. Here the model must always choose, so the numbers are lower than those of the product, which may ask. The frozen tests were not used. Numbers: `research.json`.

| Model | Accuracy | Macro F1 | Against the kind in use, 95% | Right at 65% coverage |
|---|---|---|---|---|
| M0 most common step | 0.223 | 0.061 | | |
| M1 keywords | 0.472 | 0.470 | -0.323 to -0.205 | |
| M2 only the run | 0.352 | 0.304 | -0.441 to -0.326 | |
| M3 words | 0.691 | 0.693 | -0.062 to -0.030 | 0.754 |
| **M4 words and letters, the kind in use** | **0.737** | **0.737** | | **0.798** |
| M4b the same, Bengali words kept whole | 0.750 | 0.748 | +0.002 to +0.023 | 0.812 |
| M5 logistic regression | 0.729 | 0.729 | -0.018 to +0.001 | 0.800 |
| M6 multilingual E5 | 0.727 | 0.726 | -0.040 to +0.020 | 0.792 |
| M7 text and the run | 0.740 | 0.743 | -0.021 to +0.027 | 0.804 |
| M8 mean of M4b and M6 | 0.775 | 0.773 | +0.017 to +0.058 | 0.842 |

M9 (a fine-tuned language model) and M10 were not run.

## What it says

- **It overfits.** M4 is right on 100% of its training sentences and 74% of unseen ones.
- **The frozen test is probably easier than new ideas.** At 65% coverage the grouped test gives 80%, the frozen test 91%.
- **Adding the run to the text** is no clear gain (M7), and it teaches a wrong step more often (20.7% against 18.2%).
- **Bengali** gains five points when words are not cut at vowel signs (0.725 to 0.776). The shipped model cuts them. This is a defect.
- **E5 with M4b is best**, but needs a 118 MB download for four points.
- **A language that was never trained** falls to 0.50 (English), 0.33 (Bengali) and 0.49 (Banglish). Phi has not learned to work across languages.
- **More data still helps:** 0.56, 0.64, 0.69, 0.72, 0.73 with one to five fifths of the sentences.

## Calibration

| | Brier | Log loss | Calibration error |
|---|---|---|---|
| M4 | 0.398 | 0.748 | 0.025 |
| M4b | 0.383 | 0.722 | 0.030 |
| M6 | 0.385 | 0.725 | 0.032 |
| M8 | 0.338 | 0.640 | 0.079 |

These come from probabilities fitted in this test. The product shows no probability.

## Decision

v3 stays. M4b is the candidate for a v4: same size, a repaired defect, a small gain that is clear in this test. It needs the same change in the browser code and a new frozen test before it may replace v3.

## Eight example sentences

The brief's examples, with v3 and a run that never stops: "i know the formula but loop doesnt stop" gives *stopping*, "lower bound tai to answer howar kotha" gives *interval*, the other six give a question. With a run that returned a failing speed, "gravity ta kmbe kn" and "v double korle energy double hbe?" give *energy*. General questions such as "r^2 and r**2 same?" belong to Phi's chat, not to this model.
