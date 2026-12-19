# Progress

## 19 Dec 2026 (pre-window, read-only)
- Audit done. All existing suites pass (gravity.cjs, browser, tutor, duet, flow — Chrome only).
- Reproduced: forest ≡ direct rule; fraction boundaries 0/60 vs decimal 60/60.
- Docs: BASELINE, ARCHITECTURE, IMPLEMENTATION_PLAN, RESEARCH, HACKATHON_CHANGELOG. Evidence in docs/pre-event-evidence.

- Later on 19 Dec: Next.js bug fixes, `npm run build` passes without keys, localhost checked. See BASELINE.md.

## Git baseline
- Upstream history: github.com/Bushraabir/PhyCode `master` @ `8feff7c` (preserved).
- Branch: `forgehacks-dec-2026`. Pre-event baseline commit: `610a95a81262add8e673e576de868bcfcab7b734` (author email = GitHub noreply). Planning docs committed separately on top, also pre-event.
- `public/gravity.html` SHA-256 `74ba83c049f2269789e6b80a8a81659d53e1f19f603441f151e175cf8c82ab30`.
- Not pushed.

## Build priority (owner, 19 Dec)
1. Scientific verification fixes 2. Prove-the-AI-wrong challenge 3. Misconception diagnosis 4. Adaptive experiment selection 5. Independent assessment 6. UX 7. Evaluation + presentation

## Next exact step (after 20 Dec 17:00 UK)
2. Write frozen held-out verifier cases `evaluation/datasets/verifier_heldout.json` (fractions, reversed, chained, nested, equivalents, unsupported).
3. Implement `lab/constexpr.js`.

## Commands
```
node lab/build.cjs && node tests/gravity.cjs
CHROMIUM=/usr/bin/google-chrome python tests/{browser,tutor,duet,flow}.py
node docs/pre-event-evidence/audit.cjs lab
```

## Blockers
None. Repo lives at D:\others\Hackathon\PhysCode\PhyCode.
