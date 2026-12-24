# Protocol for the second test of the diagnosis

Written on 24 December 2026, before the new engine, the new models and the new test programs exist. Nothing below may be changed after the first score. Corrections are added as a dated note at the end.

## What is compared, on the same programs

1. **Rules**: the Detective as committed in 0917ecb.
2. **Active engine**: possible causes are generated from the equation of the problem, the most telling test is chosen by expected information, causes that do not fit are removed, and a question is asked when more than one kind is left.
3. **Small models**: logistic regression, random forest, extra trees, gradient boosting and a linear SVM, on features of the run, of the code, and both.
4. **Active engine with the best small model**, chosen by grouped cross-validation on training programs only.

## The test programs

- **Part A**, written by the same AI assistant that wrote the engine. After the engine is committed.
- **Part B**, written by another model (Gemma 4 on this PC) from the problem text and a wanted kind of mistake. It never sees the engine. The assistant does not read the programs before the engine is committed. Labels are then checked by reading each program, before anything is scored.
- Three problems of part A and B have never been in PhyCode: pendulum, heat in a wire, stopping distance with reaction time. For them the engine gets only the equation and the inputs.
- Groups: known kinds, two mistakes at once, no kind fits, right but unusual. All programs are synthetic. Student programs, if any arrive with consent, are a separate set.
- The set is frozen with a fingerprint, then scored once.

## How an answer counts

| Answer | Counts as |
|---|---|
| one kind named, and it is the label | right |
| one kind named, and it is not the label | **misleading** |
| a question that offers two to four kinds | useful question if the label is among them, otherwise misleading |
| "I do not know" | not known |
| any mistake named for a right program | accusation |

For two mistakes at once, naming both or offering a question with one of them counts as useful, naming one of them counts as partly right and is reported apart.

## Pass marks for the app

The active engine replaces the rules only if **all** hold:

1. No right program is accused.
2. Where it names one kind, that is the label in at least 90%.
3. It misleads on fewer programs than the rules, in a paired comparison on the same programs.
4. Right plus useful questions is higher than the rules' right answers (paired, exact McNemar p < 0.05).
5. For programs where no kind fits, it names a kind no more often than the rules.

A trained model is used in the app only if the engine with it misleads on no more programs than the engine without it, and is right or usefully asks on more (paired, p < 0.05). Otherwise it stays an experiment.

Also reported, without a pass mark: macro F1, precision and recall by kind, the confusion matrix, coverage, calibration, time, number of tests needed for a diagnosis, and whether each counterexample is real.

## Notes added later

- 24 December 2026, before any test program was run through any way of diagnosing: a trial in the browser showed that two mistakes behind one constant factor were reported as one factor. The engine now looks for two mistakes there and asks. Known wrong ideas were merged with the same general causes. Part A was already written at that moment by the same assistant, part B was not read. So for part A the claim "after the engine is committed" holds only for the first version of the engine.
- 24 December 2026, before the first score: Gemma wrote 242 programs. 71 were left out by rule, not by taste: 32 with a syntax error, 23 without the function that was asked for, 8 copies, 7 that always stop with an error and 1 that did not end. One more is left out because it is wrong by one part in a million. 80 programs that were meant to be wrong or right pass every case and count as right.
- Gemma often did not write the mistake it was asked for. The assistant read all wrong programs and labelled what the code does. More than two mistakes, or a mix that no kind describes, is "no kind fits". Many programs of part B are confused in a way that a plain formula mistake is not.
- The assistant that labelled part B also wrote the engine. A second reader has not checked the labels.
- In "clear-the-wall" and "wet-road" the problem text did not give Gemma the order of the inputs, so several programs take them in another order. They are labelled as swapped inputs, or as no kind when more is wrong.
- A model alone answers when its best share is at least 0.6. With the model, the engine uses its shares to order the causes that fit, and when nothing fits it asks with the two likeliest kinds if the best share is at least 0.6. Both limits were fixed before the score.
