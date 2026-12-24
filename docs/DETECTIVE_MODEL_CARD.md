# Model card: Misconception Detective

24 Dec 2026. A student's Python function gives a wrong answer. Which wrong idea is behind it?

**In PhyCode today: rules only.** The two models below are experiments. They are not in the app, because they did not earn it.

## How it works in the app

Student code runs on many cases. The checked physics decides what is right. The rules try 37 known wrong ideas in 5 problems, and name a cause only if exactly one of them gives every number the student got. Otherwise Phi describes the pattern, or says it does not know the idea.

## The test

114 whole programs, frozen with a fingerprint before any training or scoring: 89 wrong in one of eight kinds, 12 wrong in none of them, 13 right but unusual. Training used 536 other programs. All were **written by an AI assistant, not by students**, and the same assistant wrote the rules. More: `tests/detective-eval/README.md`.

| Way | Kind right, of 89 | Macro F1 | Wrong name | Does not know | Unknown ideas: asks, of 12 | Right programs accused, of 13 | Time |
|---|---|---|---|---|---|---|---|
| **Rules only (in the app)** | **63 (71%)** | 0.75 | 11 | 15 | 10 | **0** | 0.3 ms |
| Small model, reads the code | 8 (9%) | 0.17 | 1 | 76 | 7 | 2 | 0.2 ms |
| Small model, reads the run | 47 (53%) | 0.63 | 9 | 33 | 10 | 0 | 0.1 ms |
| Hybrid: rules, then small model | 68 (76%) | 0.76 | 14 | 7 | 8 | 0 | 0.2 ms |
| Gemma 4, reads the code | 46 (52%) | 0.48 | 32 | 8 | 4 | 8 | 1.1 s |
| Gemma 4, code and measurements | 58 (65%) | 0.56 | 26 | 5 | 5 | 9 | 1.2 s |
| Rules, then Gemma 4 | 72 (81%) | 0.76 | 17 | 0 | 5 | 0 | up to 1.2 s |

The time leaves out running the student's code. "Calls it right" happened only to the model that reads the code (4) and to Gemma with code only (3).

- **Familiar ideas are easy, new ones are not.** Rules: 35 of 35 on ideas they know, 20 of 38 on new ones, 8 of 16 on problems without a rule list. Quote these together, never the 100% alone.
- **A cause shown as proved** was the labelled kind in 35 of 35.
- **Counterexamples:** one for each of the 101 wrong programs, and a second run confirmed all 101.
- **Sampling range** for the rules: 62% to 80%. For the hybrid: 67% to 85%. They overlap, so 76% against 71% is not a proven improvement.

## Why the hybrid is not in the app

The small model spoke in 10 cases where the rules were silent, and was right in 5. A student would get a wrong reason as often as a right one. With Gemma behind the rules more were right, but 7 of the 12 ideas that fit no kind got one anyway, and Gemma on its own accused right programs. So PhyCode keeps saying "I do not know which idea this is". No pass mark was written down before the test; this is a judgement after seeing the results.

## Failure cases

- **Units called a constant factor** (7): km/h, grams or a result in kJ look like "always 1,000 times too small".
- **Parts of the physics left out** (4): three read as another kind, one not recognised.
- **Special cases missed** (2): a negative speed that gives zero or negative energy.
- **A kind named although none fits** (4 of 12): three programs that add a stray amount, and one that is wrong only for heavy cars.

These 25 hybrid failures are listed one by one in `docs/evidence-2026-12-24/detective/first-score.txt`.

## Limits

- No program came from a student, so nothing here shows how it does in a class or that anybody learns more.
- Some mistakes fit two kinds. The label is the author's choice, and nobody else checked it.
- Programs have English names only. This says nothing about Bengali or Banglish.
- The frozen test has now been seen. After any change to rules or models, a new one is needed.

## Run it again

```
node --no-warnings --experimental-strip-types tests/detective-eval/check.mjs
python tests/detective-eval/make-train.py
node --no-warnings --experimental-strip-types tests/detective-eval/features.mjs train.txt train.json
python tests/detective-eval/train.py train.json model.json
node --no-warnings --experimental-strip-types tests/detective-eval/score.mjs model.json
node --no-warnings --experimental-strip-types tests/detective-eval/summary.mjs
```

Gemma needs Ollama with `gemma4:e4b-it-qat`: `node --no-warnings --experimental-strip-types tests/detective-eval/gemma.mjs frozen.txt gemma.json`
