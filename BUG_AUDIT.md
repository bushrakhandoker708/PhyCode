# PhyCode bug audit

Baseline maintenance, done 19 December 2026, before the ForgeHacks build window. No competition features are in this work.

Baseline commit: `d73b698`. Baseline replayed with Chrome against `next dev` on 19 December, before any change below.

## Baseline replay of the recording

| Step | Observed before any fix |
|---|---|
| Sign in with no Firebase settings | Raw SDK text shown: `Firebase: Error (auth/api-key-not-valid...)`, HTTP 400 |
| Open the DSA page | Full-screen "Loading Excellence" for 35.0 s, then a false "No topics found" |
| Open `/dsa/` | HTTP 404 |
| Press Sign In on the DSA page | Nothing happens |
| Forgot password, send | URL becomes `/auth#`, then the same raw Firebase text |
| Create account | Form opens, URL becomes `/auth#` |
| Open `/gravity.html` | Works, but has no link back |

## Bugs

Paths are under `src/` unless they start with `lab/` or are in the root. T numbers are tests in `tests/app.py`.
Status of every row: fixed, and checked as shown in the last column. Checks use the Firebase emulator and a stand-in for Judge0, never the live services.

| ID | Severity | Where | Steps | Expected | Actual before | Root cause | Files | Fix | Checked by |
|---|---|---|---|---|---|---|---|---|---|
| B01 | High | all pages | Open the app with no `.env.local`, sign in | Sign-in is named as unavailable, other pages work | Raw `auth/api-key-not-valid` after a call to Google | Missing settings were replaced by the text `not-configured`, and the SDK was started anyway | `firebase/config.ts`, `firebase/firebase.ts` | Settings are checked first. With bad settings nothing starts, and each page says so | T37 |
| B02 | Critical | `/dsa` | Open the page with no answer from the database | A clear result within 10 s | Loader for 35.0 s, then a false "No topics found" | No deadline, and `getDocs` returns an empty cached list when the network fails | `hooks/useLoad.ts`, `lib/topics.ts`, `pages/dsa/index.tsx` | 9 s deadline, server-only reads, separate states for empty, refused, offline, timeout and missing settings, plus Retry | T22 to T26, T38 |
| B03 | High | `/dsa`, articles, lessons | Press Sign In | The form opens | Nothing happens | The form was mounted only on `/auth` | `_app.tsx`, `Modals/AuthModal.tsx` | Mounted once for the whole app | T03 |
| B04 | High | `/dsa`, `/dsa/` | Open the address | The roadmap | 404 | The page existed only at `/dsa/dsaHome` | `pages/dsa/index.tsx`, `next.config.js` | `/dsa` is the page. The old addresses redirect | T18, T19 |
| B05 | Medium | `/auth` | Press Create account or Forgot password | The address stays | It becomes `/auth#` | Links with `href="#"` used as buttons | `Modals/*` | Real buttons | T16 |
| B06 | High | sign-in forms | Any sign-in failure | Plain words | Raw Firebase text | `error.message` was shown directly | `lib/authErrors.ts`, `Modals/*` | One place turns error codes into plain messages | T05, T12, T15 |
| B07 | High | login | Log in with an unverified email, several times | No email unless asked | A new verification email at every login | `sendEmailVerification` was part of login | `Modals/Login.tsx`, `Auth/VerifyEmailNotice.tsx` | Removed from login. A Resend button sends one | T07 |
| B08 | High | registration | The email step fails during sign-up | The account still gets its profile | An account with no profile, and every later save fails | The profile was written after the email call, with no recovery | `firebase/profile.ts`, `firebase/authActions.ts`, `Auth/AuthProvider.tsx` | Profile first. It is completed at the next sign-in. Only missing fields are filled, never progress | T11, T13 |
| B09 | Medium | password reset | Ask for an unknown email | The same answer for everyone | It says the account does not exist | Raw SDK result shown | `firebase/authActions.ts`, `Modals/ResetPassword.tsx` | Same message for all. Real failures are still shown | T15 |
| B10 | Medium | forms, Submit | Click twice quickly | One request | Two logins, or two paid runs for each case | The guard was React state, which is one render late. My first rewrite had this fault too, and T06 and T35 caught it | `hooks/useBusy.ts`, `Playground.tsx` | The guard is a ref | T06, T35 |
| B11 | Medium | dialogs | Use the keyboard or a screen reader | Focus stays inside and returns | Focus could leave, with no dialog role | Plain `div` elements | `Modals/Dialog.tsx`, `Modals/fields.tsx` | Dialog role, focus trap and return, labels, scroll lock | T17, T42 |
| B12 | Medium | `/` | Open signed out | Feedback while the session is checked | A blank page | It returned `null` while loading, and used `push`, so Back was a trap | `pages/index.tsx` | Visible state, `replace`, and a way out after 10 s | T01, T02 |
| B13 | High | articles | Open an unknown article, or one with damaged content | 404, or the readable part | 200 with an error page, or a crash | Content was trusted as stored | `pages/dsa/article/[...slug].tsx`, `dsaArticle/Article.tsx`, `lib/topics.ts` | Real 404 and 503. Every block is checked | T21, T27, T28 |
| B14 | Low | articles | Read an article header | True details | "8 min read" on every article | Fixed text | `dsaArticle/Article.tsx` | Removed | T27 |
| B15 | High | problems | Vote or submit with no profile document | It is saved | It fails | `updateDoc` needs an existing document | `lib/progress.ts` | Creates what is missing and reads before it writes | T35 |
| B16 | Medium | problems | Press next or previous | The next stored problem | It followed a fixed list in the code | Local list used for order | `Topbar/Topbar.tsx` | Asks the live order | T33 |
| B17 | Medium | problems | The code runner is down or over quota | The runner is named as the cause | A failed test case | Runner errors and wrong answers were mixed | `lib/judge0*.ts`, `api/judge0/*`, `Playground.tsx` | Separate messages. Input is checked on the server | T36, T37 |
| B18 | Medium | `/api/judge0/test` | Open the address | No cost | It could spend paid quota | It ran a real request | `api/judge0/test.ts` | Reports only whether a key is set | code review |
| B19 | Low | problems in WebKit | Click next as Sign In appears | The next problem | The click is lost | The arrows moved sideways when the account area filled in | `Topbar/Topbar.tsx` | Fixed centre column | T33, 60 runs in a row |
| B20 | High | all database pages in WebKit | Read twice on one page | Both answers | The second read waits until it times out | WebKit held back small streamed replies | `firebase/firebase.ts` | Long polling in WebKit. Seen in Playwright WebKit on Windows, not checked in real Safari | T33 |
| B21 | Medium | `/gravity.html` | Open the lab, then go back to PhyCode | A link | No link | None existed | `lab/shell.html` | Link added | T32 |
| B22 | Medium | `/gravity.html` | Refresh | Progress stays | Progress and code are lost | Kept in memory only | `lab/saved.js` | Kept in this browser until Reset. Off for a copy opened from disk | T31 |
| B23 | Low | Setup lesson | Read the lesson | Pictures load | Two broken pictures | Placeholder `example.com` addresses | `introduction/setup.tsx` | Removed | T41 |
| B24 | Medium | home, `/dsa`, articles | Leave the page | The animation stops | It ran on for ever, once more for each visit | The frame request was never cancelled | `particles/particles.tsx` | Cancelled on leave. Off for reduced motion. Fainter behind text | T44, and 0 frames after leaving |
| B25 | Medium | several | Read the text | 4.5:1 contrast | Dark teal and grey text below that | Colours | `tailwind.config.js`, lessons | Lighter colours | contrast scan |
| B26 | Low | unknown address, crash | Open a wrong address | A way out | A bare page with no way to retry after a crash | No recovery page | `404.tsx`, `500.tsx`, `Feedback/*` | Links out, error boundary, Retry | T40 |

B01 to B05 and B21 were seen in the baseline replay. B10, B19, B20 and B23 were found by the new tests. The others were found by reading the old code, then covered by a test.

## Final results, 19 December 2026

| Suite | Passed | Failed |
|---|---|---|
| `tests/app.py`, Chrome 158 | 45 | 0 |
| `tests/app.py`, Firefox 150 | 45 | 0 |
| `tests/app.py`, WebKit 26.4 | 45 | 0 |
| Lab suites: gravity, browser, tutor, duet, flow | 5 | 0 |
| Types, lint, production build | 3 | 0 |

In WebKit, T41 leaves out two kinds of message: a database poll that ends as the page closes, and messages from the YouTube player. In Firefox it leaves out only the YouTube ones.

## Removed

`ProblemDescription.tsx`, `CircleSkeleton.tsx` and `RectangleSkeleton.tsx` were deleted. Nothing imported them.

## Not fixed, or not checked

- Live Firebase: lessons and problems load. Live login, email and profile saving are **not checked**, because that would create a real account.
- **Blocked:** real Judge0 runs. There is no key here, and a run uses paid quota.
- Live rules: the starter rules expired on 5 September 2025 and blocked everything. The owner approved `firestore.rules`, published on 19 December.
- The live problem `two-sum` stores `hiddenTestCases` in a public document, so anyone can read them. Rules cannot hide one field.
- `/api/judge0/submit` accepts guests. Limits are per server and held in memory. Someone with many addresses can still use up the daily total, so also set a limit in RapidAPI.
- `npm audit` lists 0 problems as of 19 December. New ones appear often, so run it again before submitting.
- The figures in three introduction lessons have no source. Each lesson now says so at the top. The text itself was not rewritten.
- Screen readers, real phones and real Safari were not used.

## Maintenance after the recovery pass, 19 December 2026

| Item | Before | After |
|---|---|---|
| `npm audit`, all packages | 39 (5 critical, 16 high) | 0 |
| `npm audit --omit=dev`, what the site ships | 20 (3 critical, 7 high) | 0 |
| `npm install` on a fresh copy | Failed: `framer` needs an older `framer-motion` | Works |
| Student function over 1,800 characters | Error message about imports | Says it is too long |

- Next.js went from 14.2.15 to 15.5.31, still on React 18. Version 14 has no fixes left, and one open problem was remote code execution on Windows servers.
- `framer`, `motion` and `react-router-dom` were removed. Nothing imported them.
- `undici`, `@grpc/grpc-js` and the `postcss` inside Next are pinned to fixed versions under `overrides`. `--force` was not used.
- The last 8 were in build and lint tools. `@tailwindcss/postcss` was unused and is gone, and ESLint went from 8 to 9.
- New tests: `tests/safety.py` runs 21 kinds of bad Python through the lab. `tests/gravity.cjs` also checks four elliptical orbits against Kepler's equation.
- The lab still misses narrow faults whose boundary is written as a fraction or product: 0 of 200 each, against 200 of 200 for decimals. This is recorded, not fixed. The fix is event work.

## Guest limits and data isolation, 19 December 2026

| Found | Fixed |
|---|---|
| The run limit trusted `X-Forwarded-For`, so a caller could write a new address each time and never be stopped | Uses the real connection. `TRUST_PROXY=1` is for a known proxy only |
| Checking a result had no limit, though each check uses quota | 240 a minute per address |
| No overall ceiling | `JUDGE0_DAILY_CALLS`, 1,000 by default, covers starts and checks |
| Anyone could flood the server log through `/api/errors` | 30 a minute per address |
| The test rules let any signed-in student set a like counter to any number, or change unlisted profile fields | `firestore.rules` ties each counter to one saved vote and limits profile fields |

T46 sends 22 forbidden requests, such as reading, listing or changing another student's profile. All are refused. T47 shows that a false address no longer avoids the limit. `tests/limits.cjs` checks the counting itself.
The app runs its whole test suite against the proposed rules. They were published to the live project later the same day, with the owner's approval.
