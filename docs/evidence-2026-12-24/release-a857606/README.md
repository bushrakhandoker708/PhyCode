# Release of a857606 to the live site

Live URL: https://phy-code.vercel.app/

Published on 24 December 2026 at about 20:45 UK, with reakha's approval given in the project thread at 20:27.

## What went live

- `master` is now `96bfdaa`, a merge of `forgehacks-dec-2026` at `a857606`. Its files are byte for byte the files of `a857606` (the same git tree, `3446fcab`), so the version that passed the tests is the version that runs.
- Tags on GitHub:
  - `tester-a857606`: the version for the volunteer sessions.
  - `rollback-live-5256018`: the version that was live before.

## Checks before publishing

| Check | Result |
|---|---|
| Full browser suite on exactly a857606 (Chromium, Firebase emulators, a clean copy) | Reported then as 107 PASS. **Correction, 26 Dec:** that run tested an outdated copy of the code (its home page test could not pass on a857606), so it does not show that a857606 passes. |
| Production build (`next build`) on a clean copy of a857606 | Builds |
| Environment variables the code reads | The same names as the version that was live, so no new setting is needed on Vercel |
| Firestore rules, indexes, firebase.json | Unchanged since the live version; no rules were published |
| New dependencies | None (package.json changed only in test scripts) |
| Secrets in the new code | None found; the only tracked env file is `.env.example`, without values |
| New test or admin pages | None; `/admin/pilot` and `/api/judge0/test` were already live, and `/admin/pilot` refuses anyone without an admin record |

## Smoke tests on the live site

A guest with an empty browser, no account. Desktop at 1366 × 800 and phone as an iPhone 13 in Chromium. Every step also failed if the page logged a console error or a page error.

| Step | Desktop | Phone |
|---|---|---|
| Home opens without an account ("Ask why…"), no redirect to sign-in | Pass | Pass |
| /demo shows its three ways in | Pass | Pass |
| Code runs in the browser; the Misconception Detective explains `0.5 * m * v` with its table | Pass | Pass |
| The right code solves the problem | Pass | Pass |
| Break My Algorithm finds `kinetic_energy(1, 61)` in code with a hidden limit | Pass | Pass |
| The three investigations open (Escape Earth, stopping the car, car and truck) | Pass | Pass |
| Journal opens with the Mistake Laboratory and the delete control | Pass | Pass |
| Search for "why does it rain" and /why/rain | Pass | Pass |
| /phi, /learn, /problems, the Escape Earth mission, /try, /privacy | Pass | Pass |
| No request to localhost or the emulators | Pass | Pass |

26 of 26 pass. The first phone run failed three steps because my own script clicked a hidden "Code" tab. The page was fine (see the picture), and after I fixed the script the phone run passed 13 of 13.

Also checked: source maps are not served (404), the browser code contains no server key names, and `/api/judge0/test` reports that no Judge0 key is set, so C++ runs stay off on the live site as before. Python runs in the browser and needs no key.

Not tested live: signing up or signing in with a real account, Phi's paid AI model (none is configured), and C++.

## Bengali text nobody has checked yet

- /why/rain: the Bengali answer, marked on the page as translated with AI help and not yet checked by a Bengali speaker.
- Phi on every page (/phi, /prove-phi-wrong, problem pages, investigations): Phi replies in Bengali when a visitor writes in Bengali or Banglish, including the labels in Phi's pictures. /phi says the Bengali text was not checked by a teacher yet.
- /gravity.html (the Orbit Lab): one Bengali reply about doubling the distance.

## Rolling back

Point `master` back to `rollback-live-5256018`, or redeploy that deployment in Vercel. Either needs reakha's yes.
