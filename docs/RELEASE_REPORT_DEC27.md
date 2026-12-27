# Security and reliability report: 27 December 2026

A focused review before the release. This is not a full security audit, and the site is not claimed to be completely secure. Everything was checked on the local copy and the Firebase emulator. After the release (27 Dec 13:15) only the guest journeys were repeated on the live site, gently and one page at a time; nothing was tested against the live database.

## Confirmed issues

| Issue | Severity | Affected feature | Resolution | Verification evidence | Remaining limitation |
| --- | --- | --- | --- | --- | --- |
| A leftover sample route `/api/hello` answered every visitor with the owner's full name | Low (personal data, no account data) | Server routes | Route removed (`4e72c07`) | T141: `/api/hello` gives 404 | |
| No basic safety headers: pages could be framed by other sites, and the server announced its framework | Low | Every page | `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, a `Permissions-Policy` that refuses camera, microphone and location, and no `X-Powered-By` (`4e72c07`) | T141 reads the headers | No Content Security Policy yet: the 3D scenes, workers and video embeds would need it tested first |
| Four high-severity advisories in dependencies: `es-toolkit` (through `recharts`) and `parse5` (through `jsdom` and `isomorphic-dompurify`) | Medium on paper; not reachable as far as we can see | Charts, HTML cleaning | Not changed on submission day: the `es-toolkit` issue is in its `template` helper, which the site does not call; the `parse5` one needs a breaking upgrade of `jsdom` | `npm audit --omit=dev`, 27 Dec | Upgrade after the event |
| The home page takes more than 5 s to show its headline after Back from another page, because the 3D Earth is rebuilt | Low (speed) | Home page | Not changed; the test now waits up to 20 s and says why | T39 | Slower phones will wait longer |
| With browser storage blocked or full, the gravity laboratory stopped with "This page stopped working" | Major | Laboratories, and any page that saves on the device | Before any page runs, storage that cannot be used is replaced by storage kept in memory for the visit (`src/lib/safeStorage.ts`) | T142 found it and passes after the fix | Nothing is kept for the next visit in such a browser |
| Arrows started beside the body, or were drawn with a false minimum length | Major (scientific display) | Escape Earth, laboratories, book drawings | Fixed by the 3D work (`ab71654`, `5fc5b6a`) | Checked by the 3D work, pictures in its evidence | At the very largest pressure setting (325,000 Pa) the arrows are longer than the picture |
| Escape closed Phi before the living Phi had loaded, and the keyboard focus was lost | Major (accessibility) | Phi, with the living Phi on | The button takes the focus when it appears (`08b00a8`) | T133; 320, 390 and 1366 px, closing early and late | |
| "Play with Phi" did nothing with the living Phi on and no WebGL | Major | Phi | The flat play stage opens (`08b00a8`) | Seen with WebGL blocked | |
| Closing Phi in the middle of a jump still started a sentence on landing | Minor | Phi's voice | `640ce66` | Play calls counted before (one extra) and after (none) | |
| The build could save an investigation page empty while its parts were still loading; in the browser that gave hydration errors on /investigate/escape-earth | Major | The three investigation pages | The page waits for its parts before it is saved (`c1ecb81`) | Each saved page over 10 kB (escape-earth 15,874 bytes with Phi on, 15,424 off); no error on the live site after release | |
| With reduced motion on, the living Phi kept moving on arrival | Minor (accessibility) | Phi, with the living Phi on | Phi draws a few pictures and then rests (`c1ecb81`) | T44 passed in the recheck | |
| The "two students" panel in step 4 of Escape from Earth is 529 px wide on a 375 px phone | Minor (layout) | Escape from Earth, step 4 | Not in this release; fix `1cd9eee` on branch `phone-two-students` waits for its own yes | Measured in the browser: 529 px before, 375 px with the fix's style | Not yet tested as a build |
| Alt+Shift+P can be lost when pressed the instant a page opens | Minor | Phi's keyboard shortcut | Not changed | T137, 5 of 5 after a 1.5 s wait | |

## Checked and found in order

| Area | What was checked | Evidence |
| --- | --- | --- |
| Sign-in on the server | Phi's AI route and the code runner accept a student only with a Firebase ID token whose signature, audience, issuer and expiry are checked against Google's certificates. A token that is sent but fails is refused, never turned into a guest. Guests get a signed, HttpOnly, SameSite=Strict cookie. The emulator's unsigned tokens are accepted only for `demo-` projects | `src/lib/caller.ts`; T47 |
| Requests from other sites | Paid routes refuse requests from another origin | `sameSite` in `src/lib/caller.ts`; T47 |
| Database rules | One profile at a time and only your own; no listing or deleting of students; only listed fields with size limits; vote counters move only with the student's own saved vote; feedback, pilot and event documents can be added but read only by an admin, who is listed in `/admins` and can only be added from the Firebase console | `firestore.rules`; T46 attacks it in the emulator |
| Admin page | `/admin/pilot` reads data only when the rules allow it; the check is in the database rules, not only in the page | `firestore.rules`, T83 |
| Logout | The screen and the session are cleared, also for the next student on the same browser | T09 |
| Python | Student code runs in a web worker in the browser, never on the server. Each run has a time limit (6 s for formulas, 20 s for missions, plus Skulpt's own step limit); a hung or failed worker is ended and replaced; a newer run stops the older one; printed output is discarded, so it cannot flood the page | `src/learn/python.ts`, `src/mission/run.ts`, the two workers; T85 and the mission tests |
| C++ | Runs only through Judge0, only for signed-in students, with per-minute, per-day and site-wide limits, a 100 kB code limit and CPU, memory and time limits. No key is set, so it is off | `src/pages/api/judge0/*` |
| AI spending | Phi's AI route has a size limit of 16 kB, a daily allowance per person, a site-wide dollar budget, and answers a repeated request once. No model is connected on the public site | `src/pages/api/phi.ts`, `src/lib/quota.ts` |
| Error details | Server routes answer with fixed sentences; internal errors are not sent to the browser. Browser error reports are cut to 300 characters before they are logged | the routes; `src/pages/api/errors.ts` |
| Keys | Only Firebase's public web settings use `NEXT_PUBLIC_`. Judge0 and model keys are read on the server only. `.env.example` holds placeholders; no key was found in the history (the only match is a format check) | `git log -S`, 27 Dec |
| Rendered content | No user text is rendered as HTML. The one `dangerouslySetInnerHTML` is a fixed script of the loading screen with no user input | `src/components/Home/Welcome.tsx` |
| Browser storage off or full | The main pages open without page errors | T142 |
| Phi's voice | At most one sentence at a time during eight quick jump presses; silent after Escape, after leaving the page and when the tab is hidden | 3D work, 27 Dec |
| Physics at the edges | Scientific and cinematic views give the same outcome at 1, 8, 11 and 12 km/s; 8 km/s worked by hand gives 4,764 km high and 10,301 km far (page 4,760 and 10,300), 11 km/s gives 183,500 km (page 184,000). Smallest and largest settings of every laboratory end their runs, and the numbers recomputed by hand agree | 3D work, 27 Dec |
| Missing WebGL, quick presses, memory | Without WebGL the home page, eleven laboratories and Escape Earth show the flat drawing; seven quick presses and leaving during a run give no error; six visits to 3D pages leave memory and listeners level | Checked by the 3D thread on its development server, 27 Dec |

## Not verified

- Anything on the live database, and anything on the live site beyond the guest journeys. The live rules are the 19 Dec version; the proposed ones add the feedback, pilot and events collections and have not been published.
- Signing up with a real account on the live site.
- A real phone. Phone sizes were tried in a desktop browser.
- Load or abuse at scale; the rate limits are kept in each server's memory, so several Vercel instances each have their own count.
- A Content Security Policy.
- Screen readers beyond the automated checks of names and focus.
- Safari, Firefox and 200% zoom of Phi's overlay. The smallest and largest settings were not run in 3D for the velocity laboratory.
- Nine of Phi's sentences have no recording and are shown as text only.
- A hydration warning on /learn in development (a difference in the 14th digit of a circle's position), with no visible effect.

## Rollback

Since 13:15 the live version is `c1ecb81`. The earlier version `a857606` stays available: Instant Rollback to it in Vercel, or use the tags `tester-a857606` and `rollback-live-5256018`. No database rule is published by this release.
