# AI evaluation

24 Dec 2026. Reports behind this page: `docs/evidence-2026-12-24/diagnose/`.

## Results that may be quoted

| Test | Result | Read it like this |
|---|---|---|
| v3 on `benchmark3` (150) | taught in 98, right in 89; asked in 52 | the current result |
| v1 against v2 on `benchmark2` (210) | 120 right, then 142 right; 37 repaired, 15 broken (McNemar p = 0.003) | an improvement on the same sentences. Do not compare with the row above: another set |
| v2 against v3 on `benchmark3` | 113 right, then 119 right; 7 repaired, 1 broken. 95% range of the net gain: 1 to 12 | a small step |

## Harder checks

- Close copies: without 11 test sentences that are close to training, v3 is right in 80 of 89 (`LEAKAGE_AUDIT.md`).
- Whole ideas held back, no asking: 74% on unseen ideas against 100% on its own training sentences (`GENERALISATION.md`). It overfits, and the frozen test is probably easier than new ideas.

## What went wrong, and is not hidden

- 22 of the 52 questions v3 asked were not needed.
- Energy (16 of 24) and stopping (16 of 27) are the weakest.
- When Phi names two reasons, the right one was among them in 18 of 22 cases with v3, and 25 of 27 with v2. v3 is not better here.
- On `benchmark2` v3 is right in 120 of 147 cases it teaches (82%), below the aim of 85%.
- v2 was worse than v1 on energy and stopping.
- Contradictions are still often read as one clear reason.
- What the run adds to the words was small with v2: 2.9 points.

The sorted mistakes are in `MISSES-V1.md` (48) and `MISSES-V2.md` (68).

## People

No real student has been measured. So there is no result on learning, and none may be claimed.

## Phi's conversations and the search

Phi's conversations are rules. `npm run test:talk` runs 284 written conversations; all pass, and none was written by a student. The search, on 170 new questions written by an AI: right subject shown as the answer in 124 (73%), in the top three in 166 (98%), misleading in 2; all 36 questions it does not cover got an honest no. The target of 80% was missed. How it was built and what weakens the numbers: `docs/evidence-2026-12-24/search/REPORT.md`.

## Misconception Detective

A search that chooses the next test and asks. Two new tests, frozen first and scored once: it found the cause in 83 of 103 programs with one mistake (older rules: 53), then in 15 of 34 (older rules: 24). It pointed at a wrong cause for 15 and 7 programs, the rules for 39 and 32. Neither accused one of 158 right programs. It missed two of the five pass marks on the last test, so it asks and does not name a mistake. A fourth test after a repair (132 programs) counts pointing, also by a question: search 25 of 35, rules 21 (too close to call), wrong pointers 4 against 20 (p < 0.001). Always quote all of them. The first comparison of seven ways (rules 63 of 89, rules with a small model 68, rules with Gemma 72) stays as it was. All programs were written by AI. Everything: [DETECTIVE_MODEL_CARD.md](DETECTIVE_MODEL_CARD.md), [DETECTIVE_AUDIT.md](DETECTIVE_AUDIT.md).

## Asking Phi beside a film

Rules, word search and physics, no trained model, not live. New questions written by a language model, frozen first, each set scored once for its version. First version: 96 of 235 right. Second: 179 of 233; on the same questions a free language model got 118. Third, on 25 conversations: 101 of 150 messages right (67%), below the mark of 70%, and only two conversations right to the end. Typed statements were the weak spot: wrong ones got a yes 5 times in the second test and 2 times in the third. So Phi no longer says yes or no to a typed sentence. The version after that repair is not scored. All misses: `docs/evidence-2026-12-25/film-questions/`, rules of the test: `tests/film-eval/PROTOCOL.md`.

### The third test by kind of outcome

Version `c4ba873`, each number with its sample. "Rightly unsure" means that Phi held back or asked back where the label allows it.

| Messages in conversations | All | English | Bengali | Banglish |
|---|---|---|---|---|
| Right answer or action | 64 of 150 (43%) | 40 of 66 (61%) | 11 of 42 (26%) | 13 of 42 (31%) |
| Rightly unsure, or asks back | 37 of 150 (25%) | 9 of 66 (14%) | 13 of 42 (31%) | 15 of 42 (36%) |
| Unsure or refuses without need | 12 of 150 (8%) | 2 of 66 (3%) | 5 of 42 (12%) | 5 of 42 (12%) |
| Wrong answer or action | 37 of 150 (25%) | 15 of 66 (23%) | 13 of 42 (31%) | 9 of 42 (21%) |
| Conversations right to the end | 2 of 25 (8%) | 2 of 11 (18%) | 0 of 7 (0%) | 0 of 7 (0%) |

| Statements | All | English | Bengali | Banglish |
|---|---|---|---|---|
| Right answer or action | 5 of 93 (5%) | 3 of 48 (6%) | 2 of 21 (10%) | 0 of 24 (0%) |
| Rightly unsure, or asks back | 36 of 93 (39%) | 17 of 48 (35%) | 5 of 21 (24%) | 14 of 24 (58%) |
| Unsure or refuses without need | 34 of 93 (37%) | 20 of 48 (42%) | 9 of 21 (43%) | 5 of 24 (21%) |
| Wrong answer or action | 18 of 93 (19%) | 8 of 48 (17%) | 5 of 21 (24%) | 5 of 24 (21%) |
| Wrong statements that got a yes | 2 of 51 (4%) | 0 of 29 (0%) | 1 of 9 (11%) | 1 of 13 (8%) |

Later runs on these questions are regression checks and no new evidence. The present version answers 107 of the 150 as labelled, after repairs that saw them.

**The sentence for judges.** "On 233 questions about one film, written by an AI and not by students, our rules reacted rightly to 179 (77%). A language model on our own computer, Gemma 4 (e4b, 7.5 billion parameters, 4-bit), got 118 (51%). We kept the rules, and the physics engine calculates every number." Add if there is room: "On whole conversations a newer version of the rules got 101 of 150 messages right." It covers one film, one small model with one prompt, and labels that one reader set. So it does not show that rules beat language models in general.

### The fourth test: does a memory of the experiment help?

192 new messages in 32 conversations, written by a language model, labelled and frozen before either version ran. The stable version: 132 right (69%), 4 whole conversations. With the memory: 141 right (73%), 6 whole conversations, 36 wrong answers in place of 42 (exact McNemar p = 0.035). It missed one of the five marks set before (the oldest set, 211 against 213) and every target (85% of messages, 60% of conversations). So it stays switched off. Marks, limits and every miss: `tests/film-eval/PROTOCOL.md` and `docs/evidence-2026-12-25/film-questions/fourth-score.md`.

`node --no-warnings --experimental-strip-types tests/film-eval/score-pair.mjs talks4.txt out.json`

### The fifth and sixth tests: the last sprint, two tries, both missed one mark

New: one reader for wishes in three languages, short follow-ups, undo, reset, compare, and small talk. Both sets were written by a language model, labelled by the person who wrote the rules, and frozen before any score. No student wrote any of them.

| | Fifth test: switch off | on (`7510b58`) | Sixth test: switch off | on (`19a2088`) |
|---|---|---|---|---|
| Messages right | 157 of 216 (73%) | 178 (82%) | 112 of 198 (57%) | 142 (72%) |
| English | 48 of 72 | 56 | 47 of 72 | 52 |
| Bengali | 52 of 72 | 61 | 24 of 60 | 40 |
| Banglish | 57 of 72 | 61 | 41 of 66 | 50 |
| Wrong answers or actions | 42 | 29 | 60 | 42 |
| Refused without need | 17 | 9 | 26 | 14 |
| Wishes read exactly | 30 of 50 | 43 | 25 of 52 | 40 |
| Whole conversations | 7 of 36 | 13 | 1 of 33 | 2 |
| Time per answer, middle | 5.2 ms | 7.8 ms | 3.3 ms | 5.8 ms |

Both times the switched-on version was better (exact McNemar p < 0.0001), and both times it missed one of the seven marks written before. Fifth: 9.7 points more where 10 were wanted. Sixth: the experiment changed without a wish 4 times, the stable version 3 times. The sixth was a disclosed second try with the same marks. Together 320 of 414 messages with the switch on, 269 without. The sixth set is harder and no set is typical of students. **It stays switched off.** Every miss: `docs/evidence-2026-12-25/film-questions/fifth-score.md` and `sixth-score.md`.

`node --no-warnings --experimental-strip-types tests/film-eval/score-pair.mjs talks6.txt out.json sixth`

### The seventh test: a third try, three versions, three marks missed

After the sixth test the owner asked for one more focused sprint with a new test. The marks were written before any code, the version was locked (`afbeaf2`), then a language model on our own computer wrote new conversations, and all three versions were scored once on the same 203 messages (27 December 2026). These are synthetic messages, not students, and the labels are by the one who wrote the rules.

| | Stable (in use) | `19a2088` | Revised `afbeaf2` |
|---|---|---|---|
| All messages right | 131 of 203 (64.5%) | 149 of 203 (73.4%) | 141 of 203 (69.5%) |
| English | 50 of 71 | 53 of 71 | 50 of 71 |
| Bengali | 44 of 72 | 55 of 72 | 54 of 72 |
| Banglish | 37 of 60 | 41 of 60 | 37 of 60 |
| Wrong answers or actions | 48 | 45 | 49 |
| Unsure or refuses without need | 24 | 9 | 13 |
| A value put where it was asked, the others kept | 23 of 46 | 33 of 46 | 32 of 46 |
| Only a question, but the experiment changed | 23 of 32 | 28 of 32 | 3 of 32 |
| No order at all, but the experiment changed | 23 of 131 | 33 of 131 | 4 of 131 |
| Conversations right to the end | 4 of 34 | 7 of 34 | 6 of 34 |
| Time per answer, middle and 95% | 2.8 and 7.6 ms | 8.0 and 32.0 ms | 7.4 and 17.9 ms |

The revised version changes the experiment far less often without an order, which was its main goal. But it is not clearly better than the stable one (4.9 points, exact McNemar p = 0.17), has one wrong answer more, and gets fewer messages right than the version before it. Three marks are missed, so the stable version stays. Every miss is in [seventh-score.md](evidence-2026-12-25/film-questions/seventh-score.md).

`node --no-warnings --experimental-strip-types tests/film-eval/score-three.mjs talks7.txt out.json <copy of 19a2088>`

## Run it again

`npm run test:diagnose`, `npm run benchmark:diagnose`, `node --no-warnings --experimental-strip-types tests/diagnose/selective.mjs`
