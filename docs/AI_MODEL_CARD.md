# Model card: Phi Diagnose v3

24 Dec 2026. **Experimental. Tested only on sentences written by an AI, not yet on real students.**

| | |
|---|---|
| What it is | A small text classifier: TF-IDF of words (1 to 2) and characters (2 to 5), then a linear SVM. Not a language model. |
| Where it runs | In the student's browser. The file is 2.4 MB. The sentence is not sent anywhere for this step. |
| Input | A student's explanation of a failed binary search in the mission Escape from Earth, in English, Bengali or Banglish |
| Output | One of five teaching steps (energy, objective, interval, stopping, cost), or a question first |
| Second source | The run. Steps that the finding of the run does not allow are never chosen. |
| When it asks | Fewer than 2 words, no strong step, or two steps close together. The limits were chosen on a development set, not on the test. |
| Trained on | 1,116 sentences, see [DATASET_CARD.md](DATASET_CARD.md) |

## Results on the frozen test (150 sentences, scored once)

| | Keywords | v3 |
|---|---|---|
| Right when it taught | 51 of 133 (38%) | **89 of 98 (91%)** |
| How often it taught (coverage) | 133 of 150 (89%) | 98 of 150 (65%) |
| Wrong teaching step, of all | 82 (55%) | 9 (6%) |

Never quote the 91% without the 65%. More in [AI_EVALUATION.md](AI_EVALUATION.md).

## Use

- For choosing a hint in Escape from Earth. The student can say "That's not what I meant" and pick the reason.
- **Not** for grading, for general science questions, or for other missions and problems. Those use rules and written texts.
- The numbers inside the model are SVM margins. They are not probabilities, and the page does not show them as such.
- It does not learn from students.
