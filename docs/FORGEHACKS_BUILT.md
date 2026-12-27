# What we built during ForgeHacks

ForgeHacks December 2026 ran from 20 December, 17:00 UK time. PhyCode existed before then: see "Before the event" below and the full list in [HACKATHON_CHANGELOG.md](HACKATHON_CHANGELOG.md). This page lists only what was built during the event, with the commit where each part first appeared. All times are the real commit times in UK time (the same as UTC in December). Commit dates were never changed.

**How it was made.** The project owner, one developer, directed and reviewed the work. Claude (Anthropic), an AI coding assistant, wrote most of the code under that direction. The commits carry no AI co-author line at the owner's request, which is why it is stated here instead.

**Size, from 20 Dec 17:00 to the commit this page was written at (24 Dec).** 218 commits. In `src`, 234 files changed, with about 34,000 lines added. In `tests`, 102 files changed, with about 37,000 lines added (much of that is frozen test data). The figures come from `git diff --shortstat 43604cf HEAD -- src` and `-- tests`, where `43604cf` is the last commit before the window.

**Live site.** https://phy-code.vercel.app/ is running commit `4296146` (merged as `5256018` on 24 Dec at 08:33). Everything after that is local and not yet published.

## Before the event (prior work)

- The Orbit Lab (`public/gravity.html`): prediction, Python in the browser, an orbit simulation, a rule-based tutor. Frozen in commit `17b99f8`.
- The Next.js site with sign-in, DSA articles and a server code runner.
- 19 to 20 Dec, before 17:00: redesign, the Physics Library (3 chapters), the first version of Phi (written rules, no live AI) and an audit. All listed as prior work in the changelog.

## Built during the event

### Your code has physical consequences

| What | First commit |
|---|---|
| Escape from Earth, the first mission: launches, energy, binary search found by hand, the student's Python run against real simulations, a replay of space and search side by side, a new planet solved alone | 23 Dec 11:37, `4012021` |
| Escape from Earth in 3D: Earth and the Jupiter-C model drawn with three.js, paths and results from the mission's physics only, with a 2D fallback | 23 Dec (see the changelog) |
| Problems where wrong code shows its consequence: the braking car hits the barrier in a replay of the student's own run | 23 Dec 18:54, `cea10a8` |
| Labs as 3D worlds | 23 Dec 16:06, `1162694` |
| Your own motion: a typed equation becomes graphs, a motion and checked Python | 23 Dec 10:46, `de72b3d` |

### Debugging through physics

| What | First commit |
|---|---|
| Line trace beside the crash: step through the code while the car moves | 24 Dec 09:07, `7ef3edb` |
| Compare other choices on one timeline (the counterfactual replay) | 24 Dec 07:54, `0c5a6ac` |
| Try to break my solution: a smaller failing case found by rules | 24 Dec 07:51, `f81924d` |
| Phi's "Why did this happen?" on the crash, from the run on screen, with "Rewind to that moment" | 24 Dec 15:30, `7656f10` |
| Mistake detective on the problems | 24 Dec 17:46, `0917ecb` |
| Phi investigates: it picks the most telling test and asks when tests cannot decide | 24 Dec 20:36, `f3654b0` |

### The AI parts

| What | First commit |
|---|---|
| Phi chooses the next teaching step from the student's own words (Gemma, on the owner's computer only) | 23 Dec 11:37, `4012021` |
| Phi Diagnose: a small trained classifier in the browser that names the misconception in an explanation | 23 Dec 15:42, `51b72a3` |
| Two students, the same wrong code, different help; write your own explanation | 24 Dec 08:58, `5daea3c` |
| Can you prove Phi wrong? | 24 Dec 09:23, `a0fab71` |
| A public page on how well the AI works, and its limits | 24 Dec 15:44, `812fac4` |

The evaluation results, the model card and how the test sets were kept apart are in [docs/evidence-2026-12-24/AI_EVIDENCE.md](evidence-2026-12-24/AI_EVIDENCE.md), [AI_MODEL_CARD.md](AI_MODEL_CARD.md) and [AI_EVALUATION.md](AI_EVALUATION.md). All test sentences were written with AI help, not by students.

### From curiosity to code

| What | First commit |
|---|---|
| A search with checked answers and sources, in English, Bengali and Banglish, that says so when it has no answer | 24 Dec 10:08, `bc8a7e6` |
| Why does it rain? A short answer, a cloud experiment and the rainiest-week coding challenge (sliding window) | 24 Dec 10:32, `9456dc2` |
| The new home page: "Ask why. Discover how. Write the code." | 24 Dec 10:37, `d6e9a1b` |
| Three short lessons: kinetic energy, braking, binary search | 24 Dec 15:40, `04173cc` |
| Investigations, the lessons rebuilt around experiments (in progress) | 24 Dec 17:29, `b4d2ebd` |
| Today's mystery | 23 Dec 13:48, `d7fbe52` |
| The Last Signal mission | 24 Dec 08:12, `f2d3ff5` |
| A 90-second tour, now a front door with three features one click away | 24 Dec 09:17, `0ef11d5` |
| An 8-minute challenge for testers | 23 Dec 22:58, `277edd6` |

### A reason to come back

| What | First commit |
|---|---|
| Mistake Laboratory: real mistakes come back as follow-up challenges after 1, 3, 7 and 14 days | 23 Dec 23:17, `cff9e24` |
| The map of ideas (the sunflower): what the learner has shown alone, with help, or not yet, with no percentages | 24 Dec 07:57, `872f53d` |
| Return journey in the Journal | 24 Dec 09:20, `b01af5a` |
| My discoveries: the prediction, the result, the repair and the help used, saved after each investigation | 24 Dec 17:19, `9d02645` |
| No account needed: everything except the older server-run problems works as a guest | 24 Dec (see the changelog) |

## Tests and evidence

- The full browser test suite (Chromium, against the Firebase emulators) passed 103 of 103 on commit `54f0ddb` on 24 Dec. It ran once, on one machine, and the results are automated tests only.
- Real learners: none yet. The plan for 10 volunteers is in [USABILITY_STUDY.md](USABILITY_STUDY.md), and its results table says "Pending" until sessions have been run.

## Before and after

Six pages at `43604cf` (the last commit before the window) beside the same pages now, as a new visitor sees them: [evidence-2026-12-24/before-after](evidence-2026-12-24/before-after/README.md).

## Still to add before submitting

- The rest of 24 to 27 December, added as it is committed.
