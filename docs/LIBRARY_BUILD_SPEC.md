# The Physics Library and mistake cards: build spec

Written 19 Dec 2026 from the owner's walkthrough notes of the same evening. Planning only: none of this exists in the code.
Start: 20 Dec 2026, 17:00 UK. Commits start with `[event]`.

## The journey everything serves
A student writes `1 / r*r`. PhyCode shows what Python really computed. The student tests it, repairs it, keeps a card about that exact mistake, and later answers a different question alone.
If time is short, protect this journey and cut books.

## Order
1. Verify with the Orbit Trap (`VERIFY_BUILD_SPEC.md`), held-out cases first. Still the main innovation.
2. Code debugger: what you meant, what Python read.
3. Mistake cards and the review schedule.
4. Library frame, with Gravitation chapter 2 (inverse square) around the existing lab.
5. Fluids chapter 4 with the buoyancy laboratory.
6. Mechanics chapter 3 with the projectile laboratory.
7. Notes, dashboard sections, lab notebook that survives a reload.
8. More chapters, only complete ones.

One complete flagship chapter for each of three books is the target. 22 chapters in seven days beside Verify is not realistic. The other chapters are listed as "planned", without a link.

## Step 2: code debugger
Reads the expression tree from `verify/expr.js` (one parser for Verify and this). Fixed rules, no AI, and labelled so.

| Student writes | What Python does | Say |
|---|---|---|
| `1 / r^2` | `^` binds last: `(1 / r) ^ 2`. With a decimal `r` Python stops with a TypeError | Powers are written `**` |
| `1 / r*r` | `(1 / r) * r`, about 1 for every radius | `/` and `*` have equal rank, read left to right |
| `1 / r**2 * 2`, `-1 / r**2`, `1 / 2*r**2` | scale, sign, missing brackets | Each has its own rule and its own test |

- Five rows on screen: formula you meant, your Python, how Python reads it (with brackets added), the steps at r = 4, what the orbit does.
- For `1 / r*r` at r = 4: 1 / 4 = 0.25, 0.25 * 4 = 1. The law: 1 / (4 * 4) = 0.0625.
- "The formula you meant" is a question, never a claim: "Did you mean 1 / r²?"
- One main message beside the line. Hints in order: look here, compute by hand, see the brackets, see the answer.
- Also: division by zero, no `r` in the value, name not defined, missing return, output that never changes, numbers outside the allowed range.
- Test set: at least 40 labelled expressions, including correct ones such as `1 / r / r`, `r**-2` and `(1 / r)**2`. A correct one must never get a warning.

## Step 3: cards
- Card: id, source (`written` by us, `mistake` by a rule, `own` by the student), book, chapter, question, answer, explanation, equation, evidence, history, next date.
- A mistake card stores the rule and the shortened expression, not the whole program. Same rule and same expression = same card, so no duplicates.
- The student sees the card before it is saved and may edit or refuse it.
- Every mistake rule has at least two transfer questions with other numbers (`12 / 3 * 2`). The first answer is kept apart from retries.
- Schedule: SM-2, the published SuperMemo method, with Again, Hard, Good, Easy. About 40 lines, no package. It is an old, simple method: never call it optimised. `ts-fsrs` (MIT) is the newer choice if the owner wants a dependency.
- The date is a parameter, so tests can move time. Tests: hand-worked sequences, a late review, Again on an old card, month and year ends.
- Pages: due today, new, by chapter, flagged, history. No streaks, no mastery percentage.

## Step 4: library frame
- `/library`, `/library/[book]`, `/library/[book]/[chapter]#section`. Works without login.
- One data file for each chapter, checked by a type and by a test: opening question, aims, needed before, explanation, equations, derivation, symbols with SI units, assumptions, diagrams, two worked examples, misconceptions, code, experiment, practice, summary, cards, check, references.
- A chapter missing a part cannot be marked published. The test refuses it.
- Equations: MathML written by hand, which all current browsers draw. KaTeX only if that fails.
- Menu: Home, Library, Experiments, Practice, Revision, Notebook. DSA sits under Practice. The present Lab book becomes My Lab Notebook.
- Covers: one drawn SVG for each book, in the palette. Reading ground: `.page`, text 60 to 75 characters wide.

## Steps 5 and 6: laboratories and the numbers they must reproduce
Projectile, no air resistance, flat ground. Reference is the exact solution, tolerance 1e-9 relative.
- v = 20 m/s, g = 9.8 m/s², height 0: the best angle is 45°, range 40.816 m.
- Same, height 10 m: the best angle is 39.325°, range 49.823 m. At 45° it is 49.125 m. This answers "45° is always best".
- Best angle for height h: atan(v / sqrt(v² + 2gh)).

Buoyancy. Any two of mass, volume and density set the third.
- Floating and uniform: submerged fraction = object density / fluid density. 500 in 1000 kg/m³ gives 0.5.
- Denser than the fluid: fully under, net force (object density − fluid density) × g × volume, down. Equal: neutral at any depth.
- Claim to test: "a heavier object always sinks". Counterexample: a 600 kg log of 1 m³ floats in water, a 1 kg steel ball sinks.
- Moving objects need drag. Version one shows forces and equilibrium only, and says so.

Gravitation uses the existing engine in `lab/physics.js`. No second one.

## Notes, notebook and tutor
- Notes, highlights, cards and lab runs: first in this browser, keyed by user id or `guest`, so two students on one computer never mix.
- Account sync needs new Firestore collections and new rules. Publishing rules to the live project needs the owner's yes each time. Until then: "Saved on this computer".
- Tutor: chapter text, equations and measured numbers are its only sources. Fixed answers are labelled "Offline tutor", never AI.

## Sources
- OpenStax University Physics: text is CC BY. Some artwork is marked more strictly (NC-SA), so draw our own. Write our own words, cite the section, recheck the licence on the day.
- SM-2: the description published by SuperMemo.

## What the recording notes asked and where it goes
| Note | Where |
|---|---|
| 01:12 `^`, 03:06 evidence button, misleading hint for `1 / r*r` | Repaired before the event as faults (changelog) |
| 01:20, 02:16 full explanation of precedence | Step 2 |
| 00:37, 03:13 books, notebook | Steps 4 to 7 |
| 00:02 only two problems | These are the owner's live data. More problems need new content, not code |
