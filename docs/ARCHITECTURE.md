# Architecture

Status column: **existing** = pre-event (see BASELINE.md). **planned** = to be built inside the window; nothing marked planned exists yet.

## Delivery

```
lab/*.js, shell.html, theme.css, vendor/   ──node lab/build.cjs──▶  public/gravity.html  (single offline file)
                                                                     └─ also served by Next.js at /gravity.html
```
Rule: never hand-edit `public/gravity.html`. Add new modules to `build.cjs`.

## Layers (strict separation)

```
┌───────────── UI (main thread) ─────────────────────────────────────────┐
│ flow.js  app.js  duet.js  review.js  sky.js     [existing]             │
│ challenge.js  assess.js  labbook.js             [planned]              │
└───────┬──────────────────────────────────▲─────────────────────────────┘
        │ source, radius, seed             │ evidence record (JSON)
┌───────▼──────────── Worker (per run, terminated after) ────────────────┐
│ runner.js  → Skulpt executes gravity(r) only                [existing] │
│ physics.js → orbit, sweep, fitPower, circleReference        [existing] │
│ constexpr.js → Python-subset parser, constant folding,                  │
│                boundary extraction, unsupported-syntax list [planned]  │
│ verify.js   → boundary/adjacent/midpoint probes, discontinuity          │
│               bisection, tri-state verdict                  [planned]  │
└────────────────────────────────────────────────────────────────────────┘
        │ evidence (measurements with ids, origin, seed)
┌───────▼──────────── Reasoning (main thread, pure functions) ───────────┐
│ hypotheses.js → candidate laws, direct-fit baseline, forest  [planned] │
│ select.js     → next-experiment selection (separation × simplicity)    │
│ diagnose.js   → learner-difficulty hypotheses from learner evidence    │
│ tutor.js      → hint ladder L1–L6, structured response, validator      │
│ providers/    → offline (default) | on-device LanguageModel | server   │
│ learner.js    → skill log, states, localStorage, export/import/delete  │
└────────────────────────────────────────────────────────────────────────┘
```

## Authority rules (enforced in code, tested)

| Decides | Source of truth | May NOT be overridden by |
|---|---|---|
| Numeric values shown to learner | Worker measurement records | Classifier, tutor, LLM |
| Verdict (CONTRADICTED / CONSISTENT ON TESTED INPUTS / INSUFFICIENT EVIDENCE) | `verify.js` | Classifier votes, LLM text |
| Which law family output resembles | `hypotheses.js` (forest + direct rule, both reported) | — (advisory only) |
| What the learner may misunderstand | `diagnose.js` from learner evidence (prediction, trace answer, explanations) — never from starter code alone | Model confidence |
| Mastery state | `learner.js`, independent first attempts only | Assisted attempts, retries |

LLM output is rendered only after the validator checks: JSON schema, every number appears in the evidence record (tolerance on formatting only), `evidenceIds` exist, no verdict words that contradict the verifier, no solution code unless hint level 6 was explicitly requested in practice mode.

## Evidence record (planned schema)

```json
{ "id":"m-0007", "runId":"run-3", "seed":19122026, "sourceHash":"sha256…",
  "r":2, "actual":0.5, "expected":0.25, "absError":0.25, "relError":1.0,
  "origin":"learner-chosen|boundary-probe|grid|refinement|replay",
  "units":"normalized (GM=1)" }
```

## Security assumptions
- Student code: Skulpt in a dedicated worker, source ≤1,800 chars, token deny-list, `execLimit`, main-thread 5 s termination, output magnitude ≤1000. Suitable for **trusted local exercises**; not a sandbox for hostile code.
- Static analysis never executes source: hand-written tokenizer/parser, node/depth/magnitude limits.
- No network by default. Server provider (planned) is opt-in, consent-gated, key only in server env, never in the bundle.

## Next.js app
Existing pre-event platform (auth, DSA, Judge0). Starts without `.env.local`; sign-in and problem data are then disabled (`firebaseConfigured` in `src/firebase/firebase.ts`). Out of scope for the competition entry except hosting `/gravity.html` and the optional `/api/tutor` route.
