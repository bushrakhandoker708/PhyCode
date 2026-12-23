# Progress

## 19 Dec 2026 (pre-window, read-only)
- Audit done. All existing suites pass (gravity.cjs, browser, tutor, duet, flow — Chrome only).
- Reproduced: forest ≡ direct rule; fraction boundaries 0/60 vs decimal 60/60.
- Docs: BASELINE, ARCHITECTURE, IMPLEMENTATION_PLAN, RESEARCH, HACKATHON_CHANGELOG. Evidence in docs/pre-event-evidence.

- Later on 19 Dec: Next.js bug fixes, `npm run build` passes without keys, localhost checked. See BASELINE.md.

## Git baseline
- Upstream history: github.com/Bushraabir/PhyCode `master` @ `8feff7c` (preserved).
- Branch: `forgehacks-dec-2026`. Pre-event baseline commit: `17b99f8e6770009e0a27fa3aa346dccdedbca220` (author email = GitHub noreply). Planning docs committed separately on top, also pre-event.
- `public/gravity.html` SHA-256 `74ba83c049f2269789e6b80a8a81659d53e1f19f603441f151e175cf8c82ab30`.
- Not pushed.

## Build priority (owner, 19 Dec)
1. Scientific verification fixes 2. Prove-the-AI-wrong challenge 3. Misconception diagnosis 4. Adaptive experiment selection 5. Independent assessment 6. UX 7. Evaluation + presentation

## Checkpoint, 19 Dec 2026 (before the window)
- Baseline repair, visual consistency and package upgrades are finished and tested. Results: `BUG_AUDIT.md`.
- Full brief from the owner is turned into `docs/VERIFY_BUILD_SPEC.md`. That file is the order of work.
- No competition code exists yet.

## Next exact step (not before 20 Dec 2026, 17:00 UK)
1. Check the clock. Record the baseline commit in `docs/HACKATHON_CHANGELOG.md`.
2. Commit the frozen held-out cases, `evaluation/datasets/verifier_heldout.json` (fractions, products, reversed, chained, nested, correct equivalents, unsupported).
3. Build `verify/expr.js`, then `verify/check.js`, then follow the spec table.

## Commands
```
node lab/build.cjs && node tests/gravity.cjs
CHROMIUM=/usr/bin/google-chrome python tests/{browser,tutor,duet,flow,safety}.py
node docs/pre-event-evidence/audit.cjs lab
```

## Blockers
None. Repo lives at D:\others\Hackathon\PhysCode\PhyCode.
