# The AI in PhyCode, for judges

**In one sentence:** when a student's program is wrong, Phi does not guess why. It tests, rules causes out, and asks the student when tests cannot decide.

## Try it in two minutes: `/phi-investigates`

1. **The test that tells most.** A program forgets to square the speed. Phi keeps the mass fixed and doubles the speed: physics gives four times the energy, the program two times.
2. **A question.** Every answer is 1,000 times too small. Kilojoules, grams or a wrong number would all do that. No test can separate them, so Phi asks which unit was meant.
3. **"I do not know."** A program walks through a fall in steps that are too large. No cause fits, and Phi says so.

You can change each program and try again. The same help appears below a wrong answer on the formula problems.

## What is AI, and what is not

| | |
|---|---|
| Right or wrong | physics in code. Never an AI |
| Phi's investigation | a search that picks the most telling test. Not a trained model |
| Phi Diagnose | a small model we trained. It reads a student's explanation in the mission Escape from Earth |
| Language models | tested on our computer, not connected on the public site |

## What we measured

- We wrote the pass marks down first, froze the test programs, and scored each test once.
- On 285 new programs the search found the cause in **83 of 103** with one mistake. Our older rules found 53.
- On a second set of 138 it found **15 of 34**, and the rules 24. It pointed at a wrong cause for 7 programs, the rules for 32.
- After a repair, on a fourth set of 132, it pointed at the mistake in 25 of 35 (rules 21, too close to call) and pointed wrong 4 times (rules 20).
- It accused **none of 214** right programs in these three sets.
- It missed two of five pass marks. **So we did not let it name mistakes.** It only asks.
- We trained and compared fifteen versions of small models, and tested a language model. They answered more often and were wrong with confidence more often. We left them out.

## What we do not claim

- No student has tested this yet, so there is no result on learning.
- All test programs were written by AI.
- Passing many tests is not a proof.

More: [model card](DETECTIVE_MODEL_CARD.md), [how it works](DETECTIVE_ARCHITECTURE.md), [what failed](DETECTIVE_AUDIT.md), [datasets](PUBLIC_DATASETS.md).
