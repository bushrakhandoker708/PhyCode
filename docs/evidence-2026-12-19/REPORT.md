# PhyCode: evidence report, 19 December 2026

All results were measured on the owner's computer on this day, on local commit `f0c0162`. Nothing was pushed, deployed or bought. No paid service was called. No real student took part, so this report makes no claim about learning.

**Correction.** An earlier message said that Phi supports 19 programming mistakes. That was wrong. The set has 19 test programs: 14 with a mistake, 4 correct ones, and 1 that Phi does not recognise. Section 3 has the true list.

## In short

| | Result |
|---|---|
| Generative AI in Phi | None connected. The code for it is written and tested with a stand-in. |
| Phi on the developer's 100 questions | 98 right |
| Phi on 40 new questions, fixed before the first run | 22 right, 14 "I did not understand", 4 wrong |
| Kinds of code mistake recognised | 15 |
| Boundary benchmark in the Gravity Lab | decimal 200 of 200, fraction 0 of 200 |
| Complete chapters | 3 of 11 in the list |
| Browser tests | first run: Chrome 74 of 76, Firefox 75 of 75, WebKit 74 of 75. One WebKit failure is open |

## 1. What powers Phi

| Kind | What it is | Where | Used now |
|---|---|---|---|
| Fixed rules | A question is matched against word patterns and a word list. Spelling is repaired by counting changed letters. Answers are sentences written before. Teach Phi looks for key ideas with patterns. | `src/phi/route.ts`, `brain.ts`, `words.ts`, `glossary.ts`, `teach.ts` | Yes, for every answer |
| Mathematical solver | Reads Python and equations into a tree, calculates them, runs the student's function in a separate browser worker (Skulpt) on up to 65 inputs, compares with the equation, and looks for the smallest repair that passes every test. | `src/learn/expr.ts`, `diagnose.ts`, `equations.ts` | Yes. It alone decides whether code is right. |
| Trained machine learning | None in Phi. The older Gravity Lab has a random forest of 21 trees, trained on 1,260 made-up examples. It gives hints only. Earlier measurements found no advantage over a simple calculation. | `lab/forest.json` | Only in the lab |
| Retrieval | None in Phi: it does not search texts to build an answer. The site search compares keywords. The lab's tutor compares groups of letters to find a similar stored question. | `src/pages/search.tsx`, `lab/extra.js` | Only as described |
| Generative AI | A server route with limits, a daily budget and a check of the answer is written. It is off, there is no key, and it has made 0 real calls. Its tests use a stand-in, so the quality of real AI answers is unknown. The lab can use a model that is built into some browsers. That was never verified with a real one. | `src/pages/api/phi.ts`, `src/lib/phiModel.ts` | No |

So Phi today is a scripted helper joined to a real checking engine. It is not a conversational AI. One answer takes about 0.04 ms and uses no network.

## 2. Phi's questions

Raw table with every question and answer: [phi.md](phi.md), parts A and B.

**Developer's set, 100 questions: 98 right, 2 wrong.** The developer wrote both the questions and the rules, and repaired Phi after seeing failures. It shows that nothing broke. It does not show how well Phi understands students. When the word list was added, 7 expected answers changed from "does not know" to "explains"; 2 of the 7 were in the held-out part.

| Group | Right |
|---|---|
| Ideas, equations, finding pages, study plans | 34 of 34 |
| Code, claims, challenges | 15 of 15 |
| Word list, spelling mistakes | 19 of 19 |
| Bengali | 10 of 10 |
| Outside the subject | 8 of 8 |
| Held out | 12 of 14 |

Both misses: "Does a heavy rock hit the ground before a light one?" was not understood. "my function returns the same number every time" got a general text about functions.

**Blind set, 40 questions, written before the first run, Phi not changed afterwards:**

| Kind | Right | Did not understand | Wrong |
|---|---|---|---|
| Normal, 28 | 11 | 14 | 3 |
| Ambiguous, 5 | 5 | 0 | 0 |
| Unsupported, 7 | 6 | 0 | 1 |

The ambiguous results are generous: for "help", "test" and "what about the moon", "I did not understand" was accepted. "force and pressure" got an answer about pressure only.

Representative failures:

| Question | What Phi did |
|---|---|
| is momentum the same as energy | Answered only one of the two |
| what is an anti electron | Explained the electron |
| what is newton's third law | Explained the second law |
| gravity of the situation in politics | Explained gravity |
| does the moon fall towards earth | Did not understand |
| why is ^ not working in python | Did not understand, although its own code check knows this mistake |
| why do my ears hurt when I dive deep | Did not understand, although there is a pressure text |

**Conversation.** After "explain antiparticle", a press on "Explain simply" still goes back to the subject of the page, not to antiparticles. Phi keeps no current subject. This is the main item of the next brief.

## 3. Code mistakes

Raw table with Phi's answer for every program: [phi.md](phi.md), part C. Every row was run. The expected rule was found in 19 of 19 test programs.

| Kind | Example | Phi offers a repair that passes every test |
|---|---|---|
| Order of operations | `1 / r*r` | Yes |
| Wrong power | `1 / r` | No |
| `^` for a power | `1 / r^2` | Yes |
| Wrong sign | `-1 / r**2` | No |
| Wrong constant factor | `m * v**2` | No |
| Degrees given to `sin` | `sin(2 * angle)` | Yes |
| Plus and minus swapped | `u - a * t` | Yes |
| Whole-number division | `F // m` | Yes |
| No `return` | `m * v` alone | No |
| Unknown name | `M * v` | No |
| Python cannot read the line | `(m * v` | No |
| Input not used | `return 0.25` | No |
| Division by zero | `F / (m - m)` | No |
| Different function name or inputs | `def pull(r)` | No |
| Not allowed in the test area | `import os`, `while True` | No |

`r + 3` is reported as wrong, with its test, but without a named cause. A rule for code that is too slow exists and was not demonstrated. One odd sentence was found: for 45° Phi says the result "is multiplied by 1.225 × 10⁻¹⁶" where it should say "becomes 0".

## 4. English and Bengali

8 of 8 question pairs led to the same explanation in both languages, and the four-line explanation of `1 / r*r` has the same numbers and the same question. Table: [phi.md](phi.md), part D. Picture: `pictures/desktop-phi-bangla.webp`.

This shows that the same stored text is chosen. No Bengali teacher has checked the language. Some lesson text exists only in English. Bengali written in Latin letters ("gravity ta bujhao") is not supported.

## 5. Server limits

Measured over HTTP with a stand-in for the AI model, so no AI credit was spent. The limits are 5 a day and 2 a minute for a guest, 30 a day and 6 a minute for a student, and 1 at a time for both.

**A guest uses up the day.** These are the real answers of the server:

```text
22:02:05 question 1: 200  left 4 retry-after - s, model asked 1 times
22:02:05 question 2: 200  left 3 retry-after - s, model asked 2 times
22:02:05 question 3: 429 minute left - retry-after 60 s, model asked 2 times
22:03:06 question 4: 200  left 2 retry-after - s, model asked 3 times
22:03:06 question 5: 200  left 1 retry-after - s, model asked 4 times
22:03:06 question 6: 429 minute left - retry-after 60 s, model asked 4 times
22:04:07 question 7: 200  left 0 retry-after - s, model asked 5 times
22:04:07 question 8: 429 day left - retry-after 6953 s, model asked 5 times
22:04:07 question 9: 429 day left - retry-after 6953 s, model asked 5 times
```

The stand-in was asked 5 times, not 9. Question 9 came after the cookies were cleared and was still refused.

| Other tests (T73, `tests/quota.cjs`, `tests/limits.cjs`) | Result |
|---|---|
| 8 requests at the same moment | one 200, seven 429, the model asked once |
| The same request sent 4 times | answered 4 times, counted and asked once |
| The model fails | 502, and the student's allowance is not used |
| More than the limit in a minute | 429 with `Retry-After` |
| During an assessment | 403 |
| A false sign-in token | 401 |
| A request from another website | 403 |
| A text over 1000 characters | 400 |
| No AI key on the server | 503, as it is now |

These limits protect the AI route, which is off, and the paid C++ runs. Everything that Phi does today runs in the browser and is free. The counters are in one file on one server: with several servers each would count separately.

## 6. Browser tests

One build of local commit `f0c0162`, three browser engines, 76 journeys each. Logs: [tests](tests).

| Browser | Passed | Failed | Skipped |
|---|---|---|---|
| Chrome 158 | 74 | 2 | 0 |
| Firefox | 75 | 0 | 1 |
| WebKit (the engine of Safari) | 74 | 1 | 1 |

- **Chrome T39 and T66** failed because the test looked for old words: the link “learn to code” has another name now, and “1 card that is” became “the card that is due”. I corrected these two lines in the test, not the site. Both passed in a second run of the same build. The table keeps the first result.
- **WebKit T65** is an open failure. Phi opens and closes correctly on all 15 pages, but the browser then reports an error from the connection to the test database. It failed 4 times out of 4. The likely cause is a connection that is cut when the page changes. I have not proven that.
- **Skipped:** T76 takes two minutes and tests only the server, so it runs in Chrome alone.

**The 11 Phi journeys, first run in Chrome:**

- Passed: T65 Phi opens on every page with a button and with the keyboard, and gives the focus back (3.0 s)
- Failed at first, see above: T66 Journey with Phi: wrong code, the cause found, repaired, taught back, alone, and a card (6.9 s)
- Passed: T67 Phi shows what it looks at, forgets what is taken away, and explains marked text (0.9 s)
- Passed: T68 In an assessment Phi stays silent, and a hint elsewhere makes the answer practice (0.8 s)
- Passed: T69 Phi finds places, asks before work is lost, and opens nothing that is not on its list (1.6 s)
- Passed: T70 A talk continues on the next page, and no student sees the talk of another (1.2 s)
- Passed: T71 Phi answers in Bengali, in both languages, and keeps equations as they are (0.7 s)
- Passed: T72 The AI model is asked only by a press, is marked as AI, and the engine wins (0.7 s)
- Passed: T73 The server counts AI questions: one at a time, per minute, once per question, and never in a test (3.3 s)
- Passed: T74 Phi can be small or hidden, stays off the controls, rests, and works offline (2.6 s)
- Passed: T75 Phi does not speak first when that is off, and its memory can be deleted (1.6 s)

In Firefox all 11 passed. In WebKit 10 passed, and T65 failed.

**Other suites in Chrome:** lab missions, tutor, comparison, guided flow, physics and the 22 attacks on the code sandbox all passed.

## 7. The 200 + 200 boundary benchmark

Files unchanged: `docs/pre-event-evidence/boundary-200/cases.json`, SHA-256 `b87874074b0ca9c9d526d10ee82a3e314914ff313e026d1b23501ae47b185aef`, frozen in commit `968d7d1`.

```
node docs/pre-event-evidence/boundary-200/run.cjs
decimal   200 of 200
fraction  0 of 200
product   0 of 200
```

A fault with its edge written as `2.01` is found every time. The same fault written as `201/100` or `20.1*0.1` is never found. The cause is known: the checker reads plain numbers from the code and tests beside them, but does not calculate expressions. It was not repaired today.

## 8. One student journey

Recorded in Chrome by `tests/journey.py`, without errors on the page. Log: [journey/journey.md](journey/journey.md).

| | Step | Picture |
|---|---|---|
| 1 | The student writes `1 / r*r`. The test fails at r = 4: 1 instead of 0.0625. Phi asks whether to look at it together. | `journey/1.webp` |
| 2 | Phi shows that Python reads `(1 / r) * r`, with both steps, and asks which part undoes the division. | `journey/2.webp` |
| 3 | The experiment: an orbit with each version of gravity, and both curves. | `journey/3.webp` |
| 4 | The student answers "the last r multiplies it again". Phi agrees and asks for the repair. | `journey/4.webp` |
| 5 | The student changes the line. 65 of 65 tests agree. | `journey/5.webp` |
| 6 | A flashcard from the student's own line is kept. | `journey/6.webp` |
| 7 | A new question without help: what is `12 / 3 * 2`? The answer is 8, right. | `journey/7.webp` |
| 8 | After a full reload, the mistake is marked as repaired and answered alone, and the card is due. | `journey/8.webp` |

A program played the student. The progress is saved in this browser only, not in the account.

## 9. The Physics Library

| | Works | Note |
|---|---|---|
| Books | 3 | Gravitation and Orbits, Newtonian Mechanics, Fluids |
| Chapters | 3 complete | The inverse square law, Projectile motion, Why things float. 8 more are names only, shown as "Not written yet". |
| Steps in a chapter | 6 | Learn, Predict, Experiment, Code, Verify, Review |
| Equations | 10 | Each with sliders, graph, picture and code check |
| Simulations | 10 equation pages with 5 kinds of picture | Plus the older Gravity Lab |
| Claims to test | 9 | Prepared examples, not live AI answers |
| Flashcards | 9 ready-made | More come from the student's own mistakes |
| Practice questions | 46 | |
| Chapter assessments | 3, with 3 questions each | Short |
| Worked examples | 6 | |

The numbers are counted by `tests/evidence.mjs` from the same data that draws the pages.

## 10. Pictures

18 features at 1440 × 900 and at 390 × 844: [all-desktop.png](pictures/all-desktop.png), [all-phone.png](pictures/all-phone.png). Single pictures are in the same folder. On a phone the round Phi button can cover the last line of text until the student scrolls.

## 11. The ten most serious weaknesses

1. **Phi does not understand many normal questions**: 11 of 28 in the blind set. It forgets the subject between messages.
2. **No generative AI and no retrieval are connected.** Quality, cost and speed of real AI answers are unknown.
3. **The flagship checker misses every fault written as a fraction**: 0 of 200.
4. **No student has used it.** There is no evidence that anybody learns more.
5. **Only 3 chapters exist.** The assessments have 3 questions each.
6. **Learning progress stays in one browser.** Another device, or cleared data, means a new start. Only account data and solved problems are in Firebase.
7. **The live services are only partly proven.** Live sign-up was not tested, the changed database rules are not published, and without a Judge0 key no real C++ run was made. The tests use an emulator and a stand-in.
8. **Nobody independent checked the content.** The same AI-assisted process wrote the lessons, the rules and the tests. No physics or Bengali teacher has read them.
9. **The Gravity Lab is separate.** Phi is not there, its progress is separate, and its trained model showed no advantage.
10. **Eligibility.** Everything here was built before the event. Without substantial new work after 20 December, 17:00, the entry may not count.

Also: the sunflower still looks computer-made, and the licence named in the README has no licence file.

## 12. Prior work and competition work

**All of it is prior work.** Every feature in this report existed before 20 December 2026, 17:00 UK time. The dates of the commits show it, and `docs/HACKATHON_CHANGELOG.md` lists it: the original platform and lab, the repairs, the design, the library with its debugger, claims and revision, and Phi.

**Competition contributions so far: none.** The event section is empty, and no points are claimed for it. New work that would be distinct and substantial, if it is built during the event:

- a checker that calculates boundary expressions, measured on this frozen benchmark and on new held-out cases
- a real language model behind the limits, measured apart from the fixed rules
- answers with sources from the library
- a study with volunteers, with a question answered without help
- new chapters

Planned is not done. The organisers should be asked whether this much prior work is allowed.

## Repeat it

```
npm run test:learn
npm run test:limits
npm run test:gravity
node --no-warnings --experimental-strip-types tests/evidence.mjs
node docs/pre-event-evidence/boundary-200/run.cjs
npm run dev                                    # then, in a second window:
python tests/journey.py docs/evidence-2026-12-19/journey
python tests/gallery.py docs/evidence-2026-12-19/pictures
npm run test:app                               # BROWSER=firefox or webkit for the others
```
