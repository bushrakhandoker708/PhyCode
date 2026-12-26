# Release note: candidate for 27 December 2026

Status: **not live**. The public site stays on `a857606` until reakha says yes.

## The candidate

- Commit: `[FILLED IN AFTER THE FINAL RUN]` on `forgehacks-dec-2026`
- Build settings for the release: `NEXT_PUBLIC_QUILL=1` (Phi's bird, greeting and game). Leave `NEXT_PUBLIC_PHI_MEMORY` **unset**: that version did not pass its own test (141 of 192 against 132 without it, one of five marks missed).
- On Vercel this means adding one environment variable, `NEXT_PUBLIC_QUILL=1`, to the production environment before the deployment. Without it the site builds with the earlier gold spiral and no game.

## What changes on the live site

New pages:
- `/films`: the films with a player (poster until play, captions offered, a transcript whose times jump, a smaller file on phones, the place you stopped). Two films: "The missing 14 metres" and "One Launch, 512 Answers".
- `/phi-investigates`: how Phi chooses its next test.
- `/research`: the evaluation, with its failures.

Changed pages:
- Home: a "Talk to Phi" section, Phi's greeting with three choices, and the game "Catch the spark".
- Braking and Escape Earth pages: Phi in 3D, short lines after real results, and "Ask Phi" beside the braking film (pause, ask, compare two drives, go on at the same second).
- The Misconception Detective: Phi investigates and asks instead of naming the mistake.
- `/demo`: three demonstrations (the missing 14 metres, Escape Earth, break my algorithm).
- The Journal (`/review`): Today (carry on, come back, something new), the record sorted by kind with the next investigation and its reason, and the braking story after a repair.
- Phi everywhere: one panel and one history, a recorded voice that is off until turned on, and suggested questions that each have an answer.
- Two universes on one clock (the Parallel Universe Debugger) for braking and energy.

Not changed: sign-in, the database rules, Firebase data, paid services, the Python sandbox.

## Tests on the candidate

- Node checks (`npm run test:learn`): `[RESULT]`
- Full browser suite on a checked clean copy of the exact commit, Quill on: `[RESULT]`
- The same, Quill off: `[RESULT]`
- Exact failures: `[LIST]`

Correction from 26 Dec: the full browser runs reported from 24 Dec onward, including "107 of 107 on a857606", tested an outdated copy and do not count. The runner now refuses a stale copy or an old server and prints the commit it tests.

## Known weak points

- Free conversation is weak: in the last scored set only 2 of 25 conversations were right to the end. Typed statements get no yes or no. The repaired version has no fair score yet.
- Phi's rules answered 179 of 233 AI-written questions about one film. That covers one film only, and the questions were not from students.
- Only the braking film has a Phi that knows the scene. The other films have one moment and one checked question.
- The Bengali text has not been checked by a teacher. Bengali answers are text; there is no Bengali recorded voice.
- No real phone was tested. Phone sizes were tried in a desktop browser.
- Signing up with a real account on the live site has not been tested.
- The emulator's reads of a student's name can take many seconds after a reload (test T53 took 147 s once). This was not seen on the live site, but it was not measured there either.
- Volunteer feedback: none reported yet.

## Not built from the Phi brief of 26 December

- Other gestures: the feather trail, orbit, wing tap, and rest and wake
- Microphone and speech recognition
- Bengali speech
- A Phi that knows the scene in every film, and three Phi appearances in every lecture film
- Phi's moves inside the 3D laboratory
- A route-by-route coverage matrix with Phi open on every page
- The per-film cue register for all twelve films

## How to go back

1. Fastest: in Vercel, promote the previous production deployment (`a857606`) again.
2. In git: `master` before the merge is `96bfdaa`; the tag `tester-a857606` marks the live version and `rollback-live-5256018` the one before it.
3. To keep the release without the bird and game: remove `NEXT_PUBLIC_QUILL` and redeploy.
4. Earlier voice: set `"folder": "v1"` in `public/phi-voice/profile.json`.
