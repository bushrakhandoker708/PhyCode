# Search: what failed, what changed, what it does now

24 December 2026. All questions were written by AI. No question from a real person has been tested.

## 1. Why the first version failed

It failed 85 of the 121 questions it should cover (commit 9456dc2). By cause:

| Cause | Questions |
|---|---|
| Answer selection: the right subject was on top, but held back | 36 |
| Not found: the words were not linked to the idea | 16 |
| Ranking: right subject second or third | 16 |
| Missing content (loops, Big O, order of operations, greedy, conditions) | 6 |
| Language or spelling | 6 |
| Misleading: neighbouring subject shown as the answer | 3 |
| Equation not recognised | 2 |

So the largest part was the decision to answer, not finding the page. Phi already had checked answers to many of these questions, and the search did not use them.

## 2. Methods compared, on development questions only

199 development questions (`dev.txt`, `dev-gemma.txt`), same content for every method (`tests/search/methods.mjs`).

| Method | Right first | In top three | MRR |
|---|---|---|---|
| BM25, plain words | 44% | 55% | 0.50 |
| Letters (3 at a time) | 47% | 55% | 0.52 |
| BM25 on ideas (synonyms in three languages) | 75% | 94% | 0.83 |
| **Ideas with question frames (chosen)** | **93%** | **98%** | **0.95** |
| Frames and letters, reciprocal rank fusion | 83% | 95% | 0.90 |
| Multilingual E5-small, 118 MB | 59% | 77% | 0.71 |
| Frames and E5, reciprocal rank fusion | 84% | 97% | 0.90 |

The comparison favours the frames: they were written while looking at these questions, and the others were not tuned. The texts are in English, which hurts plain BM25 and letters on Bengali. A trained reranker was not tried.

**How it works.** Word lists turn a question into ideas (`src/learn/words.ts`), with spelling repair. An answer needs a frame whose ideas are all in the question, and the frame must cover at least 55% of the question's weight (`src/learn/discover.ts`). When two subjects fit almost equally, the page asks which one is meant. If a page fits only partly it is offered as "this may help". The limit is the more careful of the settings tried: the setting with the most answers was not taken.

## 3. Results, each set scored once on a frozen commit

| | First version, set 1 | a474d16, set 2 | a474d16, final 1 | e27bc6f, final 2 |
|---|---|---|---|---|
| Written by | Claude | Claude | Gemma | Gemma |
| Questions it should cover | 121 | 104 | 173 | 170 |
| Right subject shown as the answer | 36 (30%) | 87 (84%) | 129 (75%) | **124 (73%)** |
| Right subject on top | 72 (60%) | 96 (92%) | 155 (90%) | 157 (92%) |
| In the top three | 91 (75%) | 103 (99%) | 165 (95%) | **166 (98%)** |
| Mean reciprocal rank | not measured | 0.96 | 0.93 | 0.95 |
| Misleading | 3 | 1 | 2 | **2 (1.2%)** |
| Shows an answer (coverage) | 39 | 88 | 131 | 126 |
| "Which do you mean?", all questions | 0 | 3 of 132 | 1 of 214 | 1 of 212 |
| Not covered: honest no | 33 of 33 | 28 of 28 | 36 of 37 | 36 of 36 |
| English, Bengali, Banglish | | | 46/60, 39/58, 44/55 | 44/57, 43/57, 37/56 |
| Median and p95 time, Node on the owner's PC | | 0.4 and 1.8 ms | 0.3 and 2.1 ms | 0.4 and 2.5 ms |

**A right subject is not yet a right answer.** Claude read every text that was shown and counted those that fully answer the question: 73 of 173 in final 1, **117 of 170 (69%)** in final 2. Between them fifteen answers were written (`src/learn/answers.ts`); before that, "conservation of momentum" got only the meaning of momentum. This reading was not checked by a second person.

## 4. Against the targets

| Target | Final 2 | |
|---|---|---|
| At least 80% correct direct answers | 73% right subject, 69% full answer | **missed** |
| At least 90% in the top three | 98% | met |
| Below 2% misleading | 1.2% | met |
| Strong rejection of what is not covered | 36 of 36 | met |

In most misses the right subject is on top and held back, because unknown words make the search careful. The limit was not lowered to reach the target.

## 5. What weakens these numbers

- Set 2 is not independent: Claude wrote it and then built the search.
- Finals 1 and 2 come from Gemma, which has not seen the search. But 216 development questions came from Gemma too, with other roles and seeds. Questions that repeat an older one were removed.
- The first and later columns use different questions, so they show no exact gain. On the first 154 questions, now a regression set, the new search has 111 of 121, but it was built with them in view.
- Claude corrected Gemma's labels before scoring. Questions that make no sense were left out: 4 in final 1, 6 in final 2.
- In final 1 two of those corrections did not take effect, because of two ways to write a Bengali letter. Both rows count as misleading above. With them applied: 131 right and none misleading.
- After final 2 the two misleading answers were repaired. That is not in the numbers.

## 6. Content that is still missing

Greedy algorithms, conditions (if and else), sweep line, roller coasters and energy change, heat, electricity, light and colour, magnets, flight, spin, tides, seasons, and all of biology.
