# Security and reliability report: 27 December 2026

A focused review before the release. This is not a full security audit, and the site is not claimed to be completely secure. Everything was checked on the local copy and the Firebase emulator; nothing was tested against the live site or the live database.

## Confirmed issues

| Issue | Severity | Affected feature | Resolution | Verification evidence | Remaining limitation |
| --- | --- | --- | --- | --- | --- |
| A leftover sample route `/api/hello` answered every visitor with the owner's full name | Low (personal data, no account data) | Server routes | Route removed (`4e72c07`) | T141: `/api/hello` gives 404 | The live site keeps it until the release |
| No basic safety headers: pages could be framed by other sites, and the server announced its framework | Low | Every page | `X-Content-Type-Options`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy`, a `Permissions-Policy` that refuses camera, microphone and location, and no `X-Powered-By` (`4e72c07`) | T141 reads the headers | No Content Security Policy yet: the 3D scenes, workers and video embeds would need it tested first |
| Four high-severity advisories in dependencies: `es-toolkit` (through `recharts`) and `parse5` (through `jsdom` and `isomorphic-dompurify`) | Medium on paper; not reachable as far as we can see | Charts, HTML cleaning | Not changed on submission day: the `es-toolkit` issue is in its `template` helper, which the site does not call; the `parse5` one needs a breaking upgrade of `jsdom` | `npm audit --omit=dev`, 27 Dec | Upgrade after the event |
| The home page takes more than 5 s to show its headline after Back from another page, because the 3D Earth is rebuilt | Low (speed) | Home page | Not changed; the test now waits up to 20 s and says why | T39 | Slower phones will wait longer |
| `[FILLED IN AFTER THE FINAL RUN]` | | | | | |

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
| Missing WebGL, quick presses, memory | Without WebGL the home page, eleven laboratories and Escape Earth show the flat drawing; seven quick presses and leaving during a run give no error; six visits to 3D pages leave memory and listeners level | Checked by the 3D thread on its development server, 27 Dec |

## Not verified

- Anything on the live site or the live database. The live rules are the 19 Dec version; the proposed ones add the feedback, pilot and events collections and have not been published.
- Signing up with a real account on the live site.
- A real phone. Phone sizes were tried in a desktop browser.
- Load or abuse at scale; the rate limits are kept in each server's memory, so several Vercel instances each have their own count.
- A Content Security Policy.
- Screen readers beyond the automated checks of names and focus.

## Rollback

The live version `a857606` stays available: promote it again in Vercel, or use the tags `tester-a857606` and `rollback-live-5256018`. No database rule is published by this release.
