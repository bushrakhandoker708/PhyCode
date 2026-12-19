# PhyCode Orbit Lab · 19 December 2026

This entire version predates the ForgeHacks building window. Disclose it as prior work. Retain the original commit history. A competition entry needs substantial new work during the event.

## Try the demo

Open public/gravity.html in a browser. Everything needed is bundled, including Skulpt 1.2.0 under its included license. Use trusted arithmetic code only. The temporary worker and restricted grammar are resource controls, not a security boundary.

1. Predict what happens when distance doubles. Run the starter unmodified.
2. Open the comparison button below the orbit. Pause at the first gap, then edit the Python function and compare before and after. Try asking the tutor “r = 2.1234”. See PILOT.md for the student walkthrough.
3. Compare the measured and reference accelerations. Try another hint. Change the return line to return 1 / r**2 and run again.
4. Take the independent check. Only the question and choices are available until submission. Download your optional local summary. No identities or code are exported.

## Engineering

The existing application includes authentication, DSA, a Judge0 workspace and a projectile component. The new lab connects through Explore Labs and the practice page. It uses a scalar inward acceleration in normalized units, Newtonian circular launch speed and a velocity Verlet integrator. The largest absolute acceleration discrepancy among a grid of 385 radii plus 384 jittered probes, the launch radius, code-derived probes and up to 42 refinements determines the suggested experiment. The classifier provides hints only. Numerical tests determine pass/fail. No finite test suite proves general correctness.

Run npm ci --legacy-peer-deps then npm run build:lab and npm run test:gravity. Edit lab sources and regenerate public/gravity.html rather than editing generated code. Optional classifier retraining uses python lab/train.py with scikit-learn 1.8.0. The 21 trees learn from 1,260 synthetic examples across seven gravity laws. Votes are not calibrated confidence. Synthetic checks do not measure real learners or general Python understanding.

For the full Next.js app retain your original .env.local with NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID and NEXT_PUBLIC_FIREBASE_APP_ID. Judge0 uses server-side RAPIDAPI_HOST and RAPIDAPI_KEY. Run npm run dev and open /gravity.html. Check npm run build before deployment and review existing dependencies. Never commit credentials.

## Extended missions and verification

Use Escape to test the zero-energy threshold at a new starting radius. AI audit asks for an actual counterexample before accepting an accusation. Its candidate responses are synthetic. Try a point between 2.01 and 2.11 for the first case. Later cases change the interval. Export updated results from the Lab book at any time. It keeps the last 20 functions and sampling seeds in this tab only. The JSON omits Python and chat input. The measurements CSV records function outputs. Replay replaces current editor text, so save edits first.

The default local tutor combines a random forest, pattern checks, character trigram retrieval, measured feedback, a comparison with the previous run and practice questions. On compatible browsers, opt in under Ask about this run to generate answers using an installed LanguageModel. The prompt includes current code, selected measurements and up to three previous exchanges from this run. No cloud chat service is configured. Generated answers never determine a pass. Run python tests/tutor.py to verify the offline experience and simulated model integration.

Run npm run test:gravity for regression checks. Run python tests/browser.py after installing Playwright and its Chromium binary. The browser suite covers the fallback tutor, including a Bengali explanation. The optional device model requires a compatible installed browser model and was not verified with one. Tests are synthetic and do not establish accuracy on real student code.

## Verification notes

Select Narrow fault. The grid can miss the interval (2.01231, 2.01234). The verifier extracts numeric literals from source, probes either side and samples neighbouring midpoints. Click Zoom to largest error. A computed threshold may evade detection if its value is absent from the source. Functions are assumed to be deterministic. The browser worker is for trusted local exercises.

In tests/gravity.cjs this single controlled fault passed all 100 numerical-only sweeps with seeds 0 through 99 and failed all 100 when the literal boundaries were supplied. These are repeated tests of one fixture. A separate test exercises 100 single-radius equality faults. Correct circles are compared with the analytical positions at each time. At 720 steps the measured maximum relative position gap at unit radius was about 0.0167 percent. Halving the step size reduced end-point error by approximately four at five radii. This is an automated consistency check, not independent peer review.

## Pilot protocol

Invite volunteers with basic Python knowledge. Explain what the session file contains and get agreement before collecting it. Give each person a fresh reset and the same task of explaining why a plausible orbit can hide an error. Avoid showing them the demo solution. Ask them to correct the code and complete the independent question. Note incomplete attempts separately. Report raw counts of predictions, successful transfers and hints. Ask what confused them. A small convenience sample cannot establish learning gains. No learner trials have yet been conducted.
