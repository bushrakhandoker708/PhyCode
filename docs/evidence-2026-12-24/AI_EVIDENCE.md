# Evidence report: the AI work of 24 December

State of the branch `forgehacks-dec-2026` at 54f0ddb, on the owner's computer. **Tested, not released:** nothing of it is on the public site. The version that is public now stays as the fallback.

## Implemented

| Part | How it was checked |
|---|---|
| Phi Diagnose v3, asks when unsure and names two reasons | frozen test, scored once |
| "Why did this happen?" in Escape from Earth, from the run's own numbers | tests, browser |
| One video with reasons, loaded only after a press, then a task | tests, browser at desktop and 375 px |
| Three paths from physics to algorithms, each step with its reason | tests against the problems |
| Phi answers on "Why does it rain?" pages with sources | tests, browser |
| Phi's round button never lies on another button | browser: home at three widths, two other pages |

"Why did this happen?" also works for the car crash since 7656f10: browser test T120, and tried by hand.

Videos: the catalogue has 71. 56 English ones are used (transcript read for 16, only the page checked for 40). 15 Bengali ones stay unpublished until a person has reviewed them. No timestamps are given.

## Deployed

The public site has Phi Diagnose **v1**. Nothing in the table above is there, and it has no language model.

## Experimental

Phi Diagnose, in one mission only. Everything else named here is rules and written text. Gemma runs only on the owner's computer.

## Results

| | |
|---|---|
| v1 to v2, the same 210 sentences | 120 to 142 right; 37 repaired, 15 broken; McNemar p = 0.003; net gain 5 to 39 when whole ideas are redrawn (95%) |
| v3, 150 other sentences | taught in 98 (65%), right in 89 of them (91%); wrong step in 9 of 150 (6%); asked in 52 (35%), 22 of those not needed |
| Two reasons offered (v3) | the right one was among them in 18 of 22 cases |
| v3 without 11 test sentences close to training | right in 80 of the 89 it taught (90%), coverage 64% |
| v3's kind of model on held-back ideas, without asking | 74% right; 100% on its training sentences, so it overfits |
| Search, first version, 121 questions | right subject shown as the answer in 36, top three 91, misleading 3 |
| Search now, 170 other new questions | right subject shown as the answer in **124 (73%, target 80% missed)**, top three 166, misleading 2; a full answer in 117 by Claude's reading |
| Search now, 36 questions it does not cover | honest "no" in all 36 |
| Misconception Detective, 114 frozen programs | rules in the app: right kind in **63 of 89 (71%)**; 35 of 35 on ideas they know, 20 of 38 on new ones; 0 of 13 right programs accused. Hybrid 68 of 89, not used: [model card](../DETECTIVE_MODEL_CARD.md) |
| Break My Algorithm, 24 wrong programs that pass every ordinary test | 23 caught, 22 before the change |

The first two rows use different sentences and must not be compared. All sentences and questions were written by an AI. The 68 mistakes, case by case: [MISSES-V2.md](diagnose/MISSES-V2.md).

**Not shown:** that offering two reasons improves the final teaching decision. With v2 the right reason was among the two in 25 of 27 cases, so v3 is not better here, and no student has picked yet.

## People

None measured yet.

## Tests

- Without a browser, at 277b13a and, for search, learning and Phi, again at 54f0ddb: orbits, learning and Phi, missions, Phi Diagnose, and limits all pass. Of 284 written conversations 283 passed. The missing one, a teaching exercise on pressure, exists since e27bc6f, and all pass.
- Full browser suite on **a857606**, run by the main session: 107 passed, 0 failed, 0 skipped. One run, on one computer, in Chromium with Firebase emulators and a clean copy. These are automated tests, not people. The run before it, on a878ebc, had 104 passed and 1 failed (T61, a test that found two buttons, repaired in de64f2f).
- Full browser suite on the combined commit **54f0ddb**: 103 passed, 0 failed, 0 skipped. One run by the main session, on one computer, in Chromium with Firebase emulators and a clean copy. The run before it, on bf31aa5, had 3 failures; they were repaired. Any later change to the code needs a new run.
- **Correction, 26 Dec:** the two full browser runs above did not test those commits. Their home page test passed, and it could not pass on a857606 or 54f0ddb, so an outdated copy of the code was tested. They show nothing about these versions. The test runner now refuses a stale copy and prints the commit it tests.
- Real phones: **not measured**. 375 px was only an emulated screen.

## Limits

See [LIMITATIONS.md](../LIMITATIONS.md).
