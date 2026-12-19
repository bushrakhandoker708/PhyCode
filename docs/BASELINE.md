# Baseline — PhyCode Orbit Lab (pre-event, frozen 19 Dec 2026)

Everything in this file **predates the ForgeHacks building window** (20 Dec 2026 17:00 UK → 27 Dec 2026 17:00 UK). It is prior work and must be disclosed as such.

## Frozen artefact

| Item | Value |
|---|---|
| `public/gravity.html` SHA-256 | `74ba83c049f2269789e6b80a8a81659d53e1f19f603441f151e175cf8c82ab30` |
| Rebuild from `lab/` sources (`node lab/build.cjs`) | Byte-identical (verified 19 Dec, Node 22.23.5) |
| Lab source size | 3,845 lines across `lab/*.js`, `shell.html`, `theme.css` |
| Bundled runtime | Skulpt 1.2.0 (MIT), DM Sans, Cormorant Garamond, IBM Plex Mono (OFL), all inlined → works offline from `file://` |

## Test results before any modification (19 Dec 2026, this audit)

| Command | Result |
|---|---|
| `node tests/gravity.cjs` | PASS — 30 pattern checks, 30 paired sweeps, 100 narrow-interval sweeps (100 blind misses, 0 with literal probes), 100 equality faults, Verlet convergence at 5 radii |
| `CHROMIUM=/usr/bin/google-chrome python tests/browser.py` | PASS |
| `… python tests/tutor.py` | PASS (language model is **mocked**) |
| `… python tests/duet.py` | PASS |
| `… python tests/flow.py` | PASS at five widths |
| Horizontal overflow at 320 / 390 / 1366 px (first screen + after run) | None |

Second run on the owner's Windows 11 machine (19 Dec, Node 22.17.1, installed Chrome): rebuild byte-identical, all five suites pass, audit counts identical.

## Existing functionality (works)

- **Predict → Run → Compare → Verify** guided flow; prediction locked after first run.
- Student Python `gravity(r)` executed by Skulpt in a fresh Web Worker; 1,800-char limit, token deny-list, Skulpt `execLimit`, 5 s main-thread kill.
- Velocity-Verlet orbit (720 steps/period) vs closed-form circular reference; step-halving convergence ≈ 4× (2nd order) verified.
- Numerical sweep: 385 grid + 384 jittered radii in [1,4], launch radius, literal-derived probes, ≤42 refinements of the largest signed-error jumps.
- 21-tree random forest (7 synthetic law families, 5 radii) + 12 % plausibility gate; log-space power-law fit.
- Side-by-side "twins" orbit comparison (r = 1 vs r = 2; before vs after edit).
- Offline rule-based tutor (regex topic routing + character-trigram retrieval), radius-probe questions, optional on-device `LanguageModel` (opt-in, 15 s timeout, abort).
- Missions: Escape speed (energy threshold), AI audit (synthetic candidate values, find a counterexample), Lab book (last 20 runs, replay seed, JSON/CSV export without code or chat).
- One multiple-choice transfer question (distance factor 3–7).

## Defects and weaknesses found

### Scientific verification (P0)
1. **Equivalent-expression blind spot — reproduced.** 60 narrow faults (width 3×10⁻⁵): decimal boundaries caught **60/60**; identical boundaries written as `120131/100000` caught **0/60**. Forest voted inverse-square 21/21 in all 60. Re-run through the embedded worker matches the supplied `worker.csv` line-for-line (`docs/pre-event-evidence/`).
   Cause: `thresholds()` regex-scrapes numeric literals in [1,4]; `120131` and `100000` fall outside, so no boundary is probed.
2. Literal scraping is also accidentally helped by unrelated literals (the `2` in `r**2` becomes a probe edge).
3. Binary verdict (`pass` / fail). "All sampled checks passed" is the only positive state; no *insufficient evidence* outcome.
4. Unsupported syntax is never reported; it silently falls back to blind sampling.

### ML component (P0)
5. **Forest adds no measured predictive value.** Reproduced: ±6 %/±0.05 → forest 6,955 correct / 45 abstain / 0 wrong; direct max-relative-error rule identical. ±12 %/±0.10 → 4,958 / 2,042 / 0, identical.
   Structural reason found in this audit: `predict()` accepts the forest's label only if that law's own 12 % gate passes — the gate *is* the direct rule restricted to one candidate, so the forest can only match or abstain more.
6. Forest sees five radii only; trained on 7 families × 180 synthetic samples. Votes are not calibrated confidence.

### Tutor / "AI" (P0–P1)
7. Default tutor is regex keyword routing + authored strings; button labelled "Ask AI tutor" while no generative model is active by default.
8. Bangla reply is one fixed sentence ("distance doubles → quarter") regardless of question.
9. No hint ladder, no assistance-level tracking, no learner-difference modelling: same output → same help regardless of prediction.
10. On-device `LanguageModel` path only tested with a mock; never verified on a real device.

### Pedagogy / assessment (P0)
11. Comparison shown immediately; learner never chooses the experiment.
12. Transfer = one multiple-choice ratio question; doesn't measure experiment design or explanation.
13. No pre/post matched items; no 0–3 reasoning rubric; assisted vs independent not separated beyond `firstTransferCorrect`.
14. AI-audit mission uses JS-side synthetic values, not executed code, and a hint button that reveals the interval.

### Product / presentation (P1)
15. Root `README.md` presents "Physics Meets DSA" LeetCode clone with features that don't exist (leaderboard, relativity, community submissions, `npm start` / `requirements.txt` paths).
16. Next.js app (Firebase auth, Judge0, DSA articles) is unrelated to the lab and needs `.env.local` to run; judges should not need it.

### Security (documented, acceptable for scope)
17. Worker + deny-list + Skulpt limits are resource controls, not a sandbox. No secrets in lab. Next.js keeps `RAPIDAPI_KEY` server-side; Firebase public config via `NEXT_PUBLIC_*` (normal for Firebase).

### Not verified in this audit
- Firefox / WebKit (only Chrome available in this container; Playwright CDN blocked).
- Next.js sign-in, problem list, problem pages and Judge0 runs (no `.env.local` on this machine).

## Next.js app: bugs found and fixed 19 Dec (pre-event, after the frozen baseline commit)

The lab (`lab/`, `public/gravity.html`) was not touched. Its hash is unchanged.

| Bug | Fix |
|---|---|
| `next build` and every Firebase page crashed without Firebase keys (`auth/invalid-api-key`) | App starts with sign-in and data disabled, and logs a warning |
| `next lint` never ran: Next 14 ignores `eslint.config.mjs` | Replaced with `.eslintrc.json`. 0 errors, warnings remain. Quote-escaping rule is off |
| Links to pages that do not exist (`/dsa`, `/features`, `/community`, `/dsa/quiz`, `/dsa/projects`, `/dsa/learning-plan`, `/dsa/roadmap-download`, `/dsa-practice`, `/dsa-topics`) | Repointed, or button removed |
| "Forgot password" also submitted the login form | `type="button"` |
| Login sent a verification email every time, and a failed send blocked the redirect | Sent only to unverified accounts, failure ignored |
| Problem list skeleton never ended if the query failed | Error caught, loading cleared |
| Next/previous crashed for problems missing from the local map | Returns to the list |
| Users without `solvedProblems` crashed the table | Defaults to an empty list |
| Judge0 log messages printed `${...}` literally | Template strings |
| Dead second hamburger button on mobile, missing `grid.svg`, sideways scroll at 320 and 390 px on two articles | Fixed |

Checked on `localhost:3000`: 11 routes at 320, 390 and 1366 px. No page errors, no broken internal links, no sideways scroll. `/problems/two-sum` returns 404 without Firebase keys. The Firebase-dependent fixes were not exercised against a live project.

`npm ci` reports 39 known dependency vulnerabilities (5 critical, 16 high, 18 moderate). Not upgraded.
