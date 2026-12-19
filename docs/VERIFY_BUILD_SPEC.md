# PhyCode Verify: build spec

Written 19 Dec 2026, before the window. Planning only: none of this exists in the code yet.
Start: 20 Dec 2026, 17:00 UK. Submit by 27 Dec, 14:00 UK. Commits start with `[event]`.
Extends `IMPLEMENTATION_PLAN.md`; where they differ, this file wins.

## Identity
- Purpose: an intelligent computational science laboratory where students turn equations into programs, see the physics and check AI answers for themselves.
- Tagline: **Write the code. See the physics. Question the AI.** Second line: Turn equations into experiments.
- Three modes: Explore (Guided Gravity Lab), Build (Python and DSA), Challenge (Verify, new).

## Where it lives
- Source `verify/`, built by `node verify/build.cjs` to one offline file, `public/verify.html`. Short address `/verify`. No login, no keys, no network.
- It may import `lab/physics.js` and Skulpt (prior work, disclosed). Everything else is new files, so `git diff <baseline>` shows the event work.
- The Guided Lab stays as it is, with a link each way.

## Modules, in build order
| # | File | Does | Done when |
|---|---|---|---|
| 1 | `evaluation/datasets/*.json` | Frozen held-out cases, committed before any tuning | Hash recorded in `EVALUATION.md` |
| 2 | `verify/expr.js` | Tokeniser, parser and safe constant folding (limits in IMPLEMENTATION_PLAN) | Folds 0.5, 1/2, 2/4, 0.25, 1/4, 3/12; lists unsupported syntax with line numbers |
| 3 | `verify/check.js` | Boundary, neighbour, midpoint, domain and refinement probes; replayed counterexample; five labels | 60/60 decimal **and** 60/60 fraction faults; zero false alarms on correct equivalents |
| 4 | `verify/models.js` | Candidate laws; which remain possible after each measurement | Hand-worked examples match |
| 5 | `verify/value.js` | How well a chosen radius separates the remaining candidates | r = 1 scores 0 for 1/r against 1/r² |
| 6 | `verify/diagnose.js`, `hints.js` | Tentative diagnosis from prediction, code, experiment and explanation; five hint levels | Students A and B in the brief get different questions; learner can reject the diagnosis |
| 7 | `verify/book.js` | Local lab book, timeline, export to report, JSON and CSV, print, delete | Export and re-read gives the same data; delete leaves nothing |
| 8 | `verify/app.js`, `theme.css` | The screens below | Full journey passes in three browsers |
| 9 | `evaluation/run.py` | One command for every comparison | Two runs give identical JSON |

## Labels (the only ones allowed)
Counterexample found. No discrepancy found within tested conditions. Insufficient evidence. Unsupported expression. Numerical result inconclusive.
Never "correct" or "proved" from sampling. The classifier cannot change a label.

## Screens
1. **Orbit.** First view: moving orbit from `1 / r` at r = 1, the claim, the code, and three answers (correct, wrong, not enough evidence) with confidence. Button: Challenge the AI. Text: "Prepared example. Not a live AI answer."
2. **Investigate.** Three experiments. Choose radius, speed and duration, predict, then run. Claimed model beside the reference, with table, absolute and relative error, time slider, replay.
3. **Weigh.** Which candidate laws survive, what each experiment ruled out, has your confidence changed?
4. **Explain and repair.** Choose or write the reason, edit the Python, repeat the same experiments.
5. **On your own.** Transfer task with no hints. First answer stored separately.
6. **Lab book.** What I believed, tested, saw, changed and now understand.

## Physics that must be stated on screen
- Units: GM = 1, launch radius in units of the first orbit. Launch speed is sqrt(1/r0), the circular speed of the **inverse-square reference**, the same for both models.
- `1/r` and `1/r²` agree only at r = 1. A circular orbit at r0 = 1 samples only r = 1, so it cannot tell them apart. That is the trap.
- r0 = 2: needed inward acceleration v²/r = 0.25, the claim gives 0.5, so its path falls inside the circle.
- An orbit that looks different is not proof by itself: changing the speed also changes the shape. The evidence is measured acceleration against the reference.
- Show integrator error (halved step) next to model error so they are not confused.

## Transfer task: inverse-square light
Claim: `intensity(d) = P / (4 * pi * d)`, with P = 4π so it matches at d = 1. Reference `P / (4 * pi * d**2)`. At d = 2 the claim gives 0.5, the reference 0.25. New context, same reasoning, exact reference, no integrator.
Scoring 0 to 3: prediction, informative test, justified conclusion. One point each.

## Trust challenges (P1, after everything above passes)
Correct; wrong power; right only at r = 1, 2 and 3; narrow fault behind a fraction; wrong units; coarse time step that fakes energy gain. Answers: accept, reject, investigate further.

## Model comparison
Direct rule, existing forest, logistic regression, decision tree, better features, hybrid with abstention. Split by function family, equivalent spellings kept in the same group. Report accuracy, macro F1, per-class figures, confusion matrix, coverage, abstention, speed and calibration, whoever wins. Known today: the forest ties the direct rule exactly, so it is not the headline.

## Look
Owner's palette: ivory #F7F5F0, white, ink #191D2B, indigo #28234A, coral #CC5037, teal #087F78, grey #656B78. This is close to the lab before commit `781c14b`. Apply it to the **whole site** through the tokens in `tailwind.config.js`, `globals.css` and `lab/theme.css`, not only to Verify, because the owner also asked for one consistent look. Check contrast on rendered pages.

## Order
Day 1: 1 to 3. Day 2: 4, 5, screens 1 and 2. Day 3: 6, screens 3 and 4. Day 4: transfer, lab book. Day 5: evaluation, trust challenges, home page and palette. Day 6: pilot kit, demo script, docs, sceptical review and fixes. Day 7: owner records the video and submits.
Cut from the bottom of this list if time is short: offline mode, trust challenges, CSV.

## Regression gate for each commit
`npx tsc --noEmit`, `npm run lint`, `npm run build`, `node tests/gravity.cjs`, `tests/{browser,tutor,duet,flow,safety}.py`, `npm run test:app`.
