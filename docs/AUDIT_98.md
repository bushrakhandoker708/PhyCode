# Gap audit against the ForgeHacks criteria (24 Dec 2026, 21:30 UK)

This is a short audit for the final sprint. The five criteria are weighted equally. The live tester version is `a857606` (master `96bfdaa`); the branch is `forgehacks-dec-2026`.

Status words:
- **Done**: in the live version and covered by the browser suite.
- **Branch**: committed after a857606, not live.
- **Experimental**: works, but is labelled as unproven.
- **Missing**: not built.
- **Unverified**: built, but not checked in the way a judge would expect.

## 1. Real-world impact (largest gap)

| Item | Status |
|---|---|
| Guest access to everything a judge needs (home, /demo, problems, investigations, Journal) | Done (live smoke test, 26/26) |
| Results from real people | **Missing.** The study plan and record sheet are ready (`docs/USABILITY_STUDY.md`), with every result "Pending" |
| Bengali text checked by a speaker | **Unverified** (/why/rain, Phi's replies, one Orbit Lab reply) |
| Speed on a real low-end phone | **Unverified** (only emulated) |

The one thing that moves this score is ten sessions with real people, five in each round, reported honestly. Nothing in the code can stand in for that.

## 2. Technical implementation and AI

| Item | Status |
|---|---|
| Physics checker as the authority; Python in a browser worker | Done |
| Misconception Detective (rules; 63/89 on its first test) | Done |
| Phi asks instead of naming the cause, with a new frozen test (83/103, then 15/34 on new programs, 0/158 right programs accused) | Branch (`ee511d8`), full suite not yet run |
| Break My Algorithm | Done |
| Phi Diagnose (trained classifier, Escape Earth) | Experimental, synthetic data only |
| Adaptive experiment choice by information gain | Partly on the branch; phase 2 of the plan, AI session |
| Evidence page | `/ai-evidence` live; `/research` is planned (AI session) |

The gap is to show the reasoning: a diagram, the comparison and the failures, on one page in the site's menu, with the numbers always quoted together.

## 3. Innovation and creativity

| Item | Status |
|---|---|
| Code that drives a physical world (crash replay, rocket launches, "What if?") | Done |
| Investigations: predict, run, explain, repair, apply | Done (three) |
| Parallel Universe Debugger with first divergence | Missing; phase 3 of the plan, 3D session |
| Seeds of the sunflower as real learning events | Missing (mine, phase 4) |

## 4. Execution and completeness

| Item | Status |
|---|---|
| Full browser suite on the exact live commit | Done: 107/107 on a857606 |
| Firefox and WebKit runs | **Unverified** since 23 Dec; the suite supports them (`BROWSER=firefox|webkit`) |
| No WebGL, reduced motion, AI off, refresh, keyboard | Covered by some tests on Chromium; not re-run across browsers for the final version |
| C++ runs on the live site | Off (no Judge0 key); the site says so |

## 5. Presentation and communication

| Item | Status |
|---|---|
| README | **Out of date.** It leads with Phi Diagnose and does not mention the investigations, Detective, Break My Algorithm, the Journal or /demo |
| /demo as the front door | Done, but its three ways are a collision, Escape Earth and Challenge Phi. The plan asks for The Missing 14 Metres, Escape Earth and Break My Algorithm, each with a wrong program to run, repair and replay |
| What we built during ForgeHacks | Done (`docs/FORGEHACKS_BUILT.md`, before-and-after pictures), but not visible on the site or at the top of the README |
| Video (under 3 minutes) | In progress (video session) |
| Devpost text | Missing |
| Asset credits | Scattered (`public/flight/CREDITS.md`, About page, README); one list is needed |

## Order of work for me

1. Fixes found by tomorrow's volunteers, as they come.
2. /demo with the three named demonstrations: a prepared wrong program, its failure, the repair, the replay.
3. The daily return in the Journal, with seeds for real events.
4. README, Devpost text, changelog brought up to date, one credits list, the event contribution visible from the site.
5. Final run on the candidate: the full suite on Chromium, Firefox and WebKit, the phone, and the release report.
