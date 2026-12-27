# Phi: what is live, what is not, and which number belongs to what

25 December 2026. One page for the video, the Devpost text, the README and /research. If the next release goes live, only the first table changes.

## Where each part is

| Part | Live today (`a857606`, on master as `96bfdaa`) | On the branch only | Kind |
|---|---|---|---|
| Phi looks at your numbers after a wrong answer, with fixed patterns, and asks | yes | | rules |
| Break my algorithm: finds a failing case and makes it as small as it can | yes | | search and physics |
| Phi Diagnose v3 in the mission Escape from Earth | yes, labelled experimental | | small trained text classifier |
| Phi chooses the test that tells the most and rules causes out ("Phi investigates") | **no** | yes | search and physics, no trained model |
| Ask Phi beside the braking film | **no** | yes, first version, still being tested | rules, word search, physics |
| /research, /phi-investigates | **no** | yes | pages |
| Gemma (language model), fifteen small models for code mistakes | no | no, only compared on our computer | experiments, left out |

## Which number belongs to which version

| Number | Belongs to | Model card |
|---|---|---|
| Right in 89 of the 98 cases where it taught, out of 150 sentences | Phi Diagnose v3, **live** | [AI_MODEL_CARD.md](AI_MODEL_CARD.md) |
| 63 of 89 (test 1), 53 of 103, 24 of 34, 21 of 35 | the older rules, which are the ones **live** | [DETECTIVE_MODEL_CARD.md](DETECTIVE_MODEL_CARD.md) |
| 83 of 103 (test 2) | Phi's search, first version (`bd75358`), never live | the same |
| 15 of 34 (test 3) | Phi's search, second version (`0ed2e6e`), never live | the same |
| 25 of 35 pointed right, 4 wrong pointers against 20 for the rules (test 4) | Phi's search **as it is on the branch now** (`583d2f5`) | the same |
| 96 of 235 | Ask Phi beside the film, first version (`3bcc764`), never live | [FILM_TUTOR.md](FILM_TUTOR.md) |
| 179 of 233 new questions, where the first version gets 83 | Ask Phi beside the film, second version (`7eef430`), never live | the same |
| 24 of 96 statements judged right, 5 wrong ones got a yes. 64 of 96 messages in conversations right | the same second version. Quote these together with the 179 | the same |
| 101 of 150 new messages in 25 conversations right (67%, 70% wanted), 2 conversations right to the end. 93 statements: 2 wrong ones got a yes, 3 right ones a no | the third version (`c4ba873`), never live | the same |
| 132 of 192 new messages in 32 conversations right (69%), 4 conversations right to the end | the version on the branch now (scored at `47e7f87`; one Bengali repair after it). It says neither yes nor no to a typed statement | the same |
| 141 of 192 (73%), 6 conversations right to the end | the same with a memory of the experiment. It missed one of its five marks and all targets, so it is switched off | the same |
| 178 of 216 (82%) and 142 of 198 (72%), where the stable version gets 157 and 112. Whole conversations 13 of 36 and 2 of 33 | the same after the last sprint (`7510b58`, `19a2088`). Quote both tests together. Each missed one mark, so it is switched off | [AI_EVALUATION.md](AI_EVALUATION.md) |
| 141 of 203 (69%), where the stable version gets 131 and `19a2088` gets 149. Whole conversations 6 of 34 | the third try (`afbeaf2`, 27 December). It missed three marks and stays switched off. Quote all three tests together, never the best one alone | [AI_EVALUATION.md](AI_EVALUATION.md) |
| 118 of 233, where the rules get 179 | Gemma 4, a free language model on our own computer, as the reader of the same questions. Only compared, never live | the same |

Test 4 counts pointing, also by a question. Tests 2 and 3 count naming. Do not put them in one row or call them progress. All programs and sentences were written by AI, none by a student.

## Sentences that are true

- **If the branch is live when the video is shown:** "When an answer is wrong, Phi does not guess. It picks the test that tells the most. When no test can decide, it asks." Then: "On a test of 132 new programs, frozen before the score, Phi's search pointed at the right mistake in 25 of 35, and at a wrong one 4 times. Our older rules: 21, and 20 times. So it asks, and does not name your mistake."
- **If it is not live:** say "in the next version" before Phi picks a test, or show Break my algorithm and Phi Diagnose, which are live.
- Phi Diagnose: "a small model that we trained, still experimental. It taught in 98 of 150 test sentences and was right in 89 of those."

- **Rules and language model:** "On 233 questions about one film, written by an AI and not by students, our rules reacted rightly to 179 (77%). A language model on our own computer, Gemma 4 (e4b, 7.5 billion parameters, 4-bit), got 118 (51%). We kept the rules, and the physics engine calculates every number." Add if there is room: "On whole conversations a newer version of the rules got 101 of 150 messages right." It covers one film, one small model with one prompt, and labels that one reader set. So it does not show that rules beat language models in general.

## Not true, so please do not say it

- "Phi found the cause in 83 of 103" about the version that people can open. That was an earlier version of the search, and it was never live.
- "Phi is a language model", or "AI decides whether your code is right". The physics decides.
- "Phi's search was trained."
- Any effect on learning. No student has tested it.
