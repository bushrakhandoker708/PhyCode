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

## Look (approved by the owner, 19 Dec)
Warm ivory, scientific and editorial. Do not just recolour dark parts: each surface has one job.

| Surface | Colour | Used for |
|---|---|---|
| Page | Ivory #F7F5F0, white panels, ink #191D2B text | Reading, claims, lessons, results, lab book |
| Simulation | Deep indigo #28234A | Orbits only. The one large dark area on a screen |
| Code | Dark editor | Python and C++ |
| Action | Burnt coral #CC5037 | The main button of each step, nothing else |
| Measurement | Scientific teal #087F78 | Numbers, plots and table marks that come from a run |
| Quiet text | Grey #656B78 | Notes and units |

- Start from the cream lab as it was before `781c14b`: its ivory page, coral actions, violet-indigo accents and Fraunces headings (the font files are still in `lab/vendor`). Bring that identity back for the lab, then extend it to the site.
- Teal on indigo and coral with white text need a measured contrast check. Use lighter tints inside the simulation.
- Claimed model and reference also differ by line style and label, never by colour alone.
- One idea per screen. Simulation first, then evidence beside code. Few cards, thin rules, real figure captions.

## Three Experiments Challenge
Three runs, no more. Four or five candidate laws. The learner predicts and runs; laws that disagree with a measurement are struck out with the numbers shown. A repeated or useless radius costs a run and is explained afterwards, not before. Ending with two laws left and saying "not enough evidence" is a correct answer.

## Replay
Every run is stored as data: hypotheses before, radius, prediction, result, hypotheses after. Replay steps through that record, so it can never show something that did not happen.

## Test data rules
- `docs/pre-event-evidence/boundary-200/cases.json` and the 60 audit cases are frozen. They are **known** cases: use them for before and after, never as proof that the method generalises.
- Held-out cases are written first in the window, from different structures and a different generator, and committed with a hash before `verify/expr.js` exists. They include correct functions, so false alarms count.
- Run the held-out set once, at the end. If it is looked at earlier, say so and report how often.
- Report both sets side by side, with unsupported cases counted separately.

## Order (owner's priorities, 19 Dec)
1. Verify with the Orbit Trap. 2. Three Experiments. 3. Fraction boundaries. 4. Adaptive tutor. 5. Transfer task. 6. Replay. 7. Pilot kit. 8. Design quality throughout.
Held-out cases come before all of these. The fraction work moves next to the Orbit Trap because the counterexample screen depends on it.
The demonstration that must be excellent: a student finds out alone why a convincing solution is wrong. If time is short, cut everything else first: trust challenges, offline mode, CSV, the extra model comparisons.

## Regression gate for each commit
`npx tsc --noEmit`, `npm run lint`, `npm run build`, `node tests/gravity.cjs`, `tests/{browser,tutor,duet,flow,safety}.py`, `node tests/limits.cjs`, `npm run test:app`.
