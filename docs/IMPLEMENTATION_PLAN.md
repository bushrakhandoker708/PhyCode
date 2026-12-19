# Implementation plan — ForgeHacks Dec 2026

Window: **Sun 20 Dec 17:00 UK → Sun 27 Dec 17:00 UK** (= 12:00 ET, confirmed on official overview/rules 19 Dec). Internal submit deadline: **27 Dec 14:00 UK**.
No competition code before the window opens. Each step = its own commit, timestamped by git, message prefixed `[event]`.

## Day-by-day

| Day (UK) | P | Deliverable | Exit test |
|---|---|---|---|
| 20 Dec 17:00 → | P0 | `constexpr.js` parser + `verify.js` tri-state verdict; freeze held-out eval cases **before** tuning | 60 ratio faults caught; new reversed/chained/nested/fraction families caught; correct equivalents not flagged; unsupported syntax listed |
| 21 Dec | P0 | `hypotheses.js` + `select.js`; evaluation harness A/B/C at equal probe budgets | `evaluation/results/*.json` produced by one command |
| 22 Dec | P0 | Flagship "Can you prove the AI wrong?" 10-step activity, 7 controlled cases, separate entry point | Browser test completes claim → counterexample → repair → replay → transfer |
| 23 Dec | P0/P1 | `diagnose.js` + `tutor.js` ladder L1–L6 + validator; Bangla templates per hint | Same faulty code + different predictions ⇒ different first question (test) |
| 24 Dec | P0/P1 | `assess.js` matched pre/post, 0–3 rubric, tutor hidden; `learner.js` skill states, export/import/delete | First attempts and retries stored separately (test) |
| 25 Dec | P1 | Lab book redesign + evidence-linked highlights; optional server provider `/api/tutor`; pilot kit + `analysis/` script | Provider unavailable ⇒ visible "Offline tutor" label (test) |
| 26 Dec | P1 | Responsive/a11y pass (9 widths, axe), perf profile, README + Devpost docs, genuine screenshots, video | All suites green; clean-clone launch |
| 27 Dec ≤14:00 | — | Submit. Signed-out link check | — |

Pilot sessions (6–10 consenting adults) only if recruits exist; otherwise report "not conducted".

## P0 design details

### 1. Syntax-aware boundary analysis (`lab/constexpr.js`)
- Tokenizer + recursive-descent parser for the subset: `def gravity(r):`, `return`, `if/elif/else`, ternary, local constant assignment, `and/or/not`, comparisons incl. chained (`a < r < b`) and reversed (`b > r`), `+ - * / // % **`, unary `±`, parentheses, int/float/underscore/exponent literals, `abs`, `min`, `max`.
- Constant folding only over literals/constant locals. Limits: ≤2,000 nodes, depth ≤32, |value| ≤1e12, `**` exponent |e| ≤64.
- Boundary extraction: any comparison whose one side folds to a constant and other side is `r` (or `±r`, `c·r`, `r**k` solved for r when invertible on (0,∞)).
- Output: `{boundaries:[…], unsupported:[{line,col,construct}]}`. Unsupported never throws silently.
- Never calls `eval`/`Function`/Skulpt for analysis.

### 2. Verification (`lab/verify.js`)
- Probes per boundary b: b, `nextUp(b)`, `nextDown(b)` (Float64 adjacent), midpoints with neighbours; plus existing grid/jitter; refinement by bisection on discontinuities in signed error.
- Verdicts:
  - **CONTRADICTED** — ≥1 replayed measurement with |err| > tol (tol = 1e-9·max(1,|ref|) + 1e-12 documented).
  - **CONSISTENT ON TESTED INPUTS** — no contradiction **and** all extracted boundaries probed **and** no unsupported syntax.
  - **INSUFFICIENT EVIDENCE** — no contradiction but unsupported syntax or unprobed boundary.
- Counterexample displayed = exact failing value; display string must round-trip (`Number(String(x)) === x`) and is replayed before showing. Prefer simplest failing radius (integers, then 1 dp, …) only if it also fails.
- Classifier output cannot change the verdict (test).

### 3. Hypotheses + experiment selection
- Candidates: k·r^-p over a grid, sign flips, constants, plus "piecewise / unknown".
- Baseline B: direct max-relative-error fit (the audit rule). C: forest (+ any learned selector).
- Selection: among radii in [1,4] from a "simple" lattice (1, 1.5, 2, 2.5, 3, 4, then finer), maximise min pairwise separation between plausible candidates; tie-break by simplicity, then novelty vs history.
- Strategy A = fixed r = 2 + generic hint.
- Evaluation: equal probe budgets (1, 2, 3, 5), families split train/test by bug template; metrics listed in `evaluation/README.md`. Publish whatever wins.

### 4. Flagship activity (separate tab "Challenge AI")
Steps 1–10 per brief. Controlled cases: 1/r vs 1/r², 1/r³, k = 0.5, outward sign, narrow piecewise, agree-only-at-anchors (e.g. `(r**3 - 9r² + 26r - 18)/r²`-style that matches at 1,2,3), correct-but-under-tested. Every claim labelled **"Controlled scenario — simulated AI claim"**. Claim text generated from the actual samples so it is literally true of them.

### 5. Diagnosis
Rule-scored hypotheses with evidence ids; competing set + "unknown"; one disambiguating question at a time; update on answer. Starter code ≠ evidence of learner belief.

## Explicit non-goals
Leaderboards, accounts, framework migration, multi-agent, fake confidence %, generated testimonials, cosmetic-only reskin.

## Risks
| Risk | Mitigation |
|---|---|
| "Mainly built during hackathon" vs large prior lab | New activity + verifier + diagnosis + evaluation are new modules with own entry point; disclose baseline hash; ask organisers early (owner action) |
| 39 known npm vulnerabilities in the Next.js app | Lab has no npm runtime dependencies. Upgrade `next` separately, with a full page check |
| Eligibility: overview says **current students** | Owner to confirm status |
| No real device LLM | Ship offline tutor as default; label generated path "untested on device" unless verified |
| Overfitting verifier to supplied 60 cases | Held-out families frozen on day 1 before tuning |
