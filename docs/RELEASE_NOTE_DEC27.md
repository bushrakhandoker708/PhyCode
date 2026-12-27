# Release note: 27 December 2026

Status: **live since 27 Dec 13:15 UK**. reakha said yes at 12:55 and set both switches in Vercel; the candidate `c1ecb81` was merged into master as `4fe5a0b`. The guest journeys were then repeated on the live site (see the end of this note).

## Two versions to choose from

| | Candidate | Tested fallback |
| --- | --- | --- |
| Commit | `c1ecb81` (live) | `1cace5f` |
| What it adds | Everything in the fallback, plus: the new home page, the rover race, the reaction-time answers, the touchable Phi, Phi's v3 voice and the arrows from the centre of mass | Phi's greeting and game, films with Phi's moment, the crashed car resting against the wall |
| Full browser suite, Quill on | Full run on `2877cee`: 122 of 123, no reruns. T44 counted 58 frames of motion with reduced motion on, from the living Phi's arrival; `c1ecb81` repaired it, and in a recheck of 28 tests on `c1ecb81` 27 passed (T44 among them). The miss was T137: Alt+Shift+P did not open Phi within 5 s when pressed the instant the page loaded. It opened 5 of 5 times after a 1.5 s wait, and it also happened on `2877cee`, so it is an old timing quirk | 119 of 120. T41 failed once because the sign-in form stayed a few seconds too long; it passed alone |
| Full browser suite, Quill off | 121 of 123 on `2877cee`, and 26 of 28 in the recheck on `c1ecb81`. T136 and T137 fail in both: they test Phi's game, which does not exist with Quill off, and have no skip | 114 of 120. T09, T41, T62 and T100 passed alone. T136 and T137 test the Play with Phi game, which only exists with Quill on |
| Node checks (`npm run test:learn`) | all passed | all passed |

The fallback does not have the reaction-time fix: there, "What is reaction time?" gets an answer about nuclear fission. The candidate (from `9497ca5` on) answers it with the film's numbers.

## Build settings on Vercel

- `NEXT_PUBLIC_QUILL=1`: Phi's bird, greeting, the Play with Phi game and the home loading screen. Without it the site builds with the earlier gold spiral.
- `NEXT_PUBLIC_PHI_ALIVE=1` (only together with the one above): the Phi you can touch, carry and watch jump. Leave it out if you want the release without it.
- Leave `NEXT_PUBLIC_PHI_MEMORY` **unset**. That version missed pass marks in all three of its tests (178 of 216 against 157, 142 of 198 against 112, and 149, or 141 for the revised try, of 203 against 131), so it stays off.
- Nothing else changes: no new keys, no paid services.

## What changes on the live site

New pages: `/films` (two films with a player, captions, transcripts and Phi's moment), `/phi-investigates`, `/research`.

Changed pages:
- **Home for visitors.** "What if your code could change the universe?", with "Launch your first rocket" and "Meet Phi". The Escape Earth mission beside it, the daily mystery (with two pendulums when it is about pendulums), three ways in (Experiment, Code, Ask Phi) with small drawn previews, the Moon rover race, your next step from the Journal, and the rest grouped into Learn, Practise and Improve.
- **The rover race.** BFS 36 moves and 126 energy against Dijkstra 38 moves and 93 energy, from the same battery: 33 saved (26.2%). Calculated in the page from the mission map.
- **Escape Earth.** The investigation leads to the mission and the film, and the mission to the film and the Journal.
- **Phi.** One panel and one history, a greeting with three choices, a recorded voice that is off until turned on, short lines after real results, the reaction-time answers.
- Braking and Escape Earth pages, the Misconception Detective, `/demo`, the Journal, the Parallel Universe Debugger: as in the earlier note.

Not changed: sign-in, the database rules, Firebase data, paid services, the Python sandbox.

## Known weak points

- Free conversation is weak: in one scored set only 2 of 25 conversations were right to the end. Typed statements get no yes or no.
- Phi's rules answered 179 of 233 AI-written questions about one film. One film only, and not students' questions.
- Only the braking film has a Phi that knows the scene. The other has one moment and one checked question.
- The Bengali text has not been checked by a teacher. There is no Bengali recorded voice.
- No real phone was tested. Phone sizes were tried in a desktop browser.
- Signing up with a real account on the live site has not been tested.
- The emulator's sign-in sometimes takes several seconds; four tests failed on it once and passed alone. Not measured on the live site.
- The touchable Phi was checked on one computer; its frame times are from a development build.
- Volunteer feedback: none reported yet.

## Not built from the Phi briefs

- Microphone and speech recognition, Bengali speech
- A Phi that knows the scene in every film
- Phi's moves inside the 3D laboratory
- A route-by-route check with Phi open on every page
- Phi's reaction on a fallen rocket in the hero

## How to go back

1. Fastest: in Vercel, Deployments, the previous production deployment (`a857606`, master `96bfdaa`), Instant Rollback.
2. In git: before this release `master` was `96bfdaa`; the tag `tester-a857606` marks the live version and `rollback-live-5256018` the one before it.
3. Keep the release but without the touchable Phi: remove `NEXT_PUBLIC_PHI_ALIVE` and redeploy. Without the bird and game too: also remove `NEXT_PUBLIC_QUILL`.
4. The new home page alone can be taken back by reverting its own commits: `a7db0ba`, `3378115`, `5d8e244`, `05aeaca`, `eef5b29` and `ff004b0` (newest first). They touch only the home page files and their tests.

## Checked on the live site after release (27 Dec, 13:16 to 13:30)

One browser, one page after the other, no account. Phi's greeting and the living Phi appear, so both switches work. Home with the three cards and their pictures; Start interactive demo opens Phi's guide (step 1 of 4) and Stop works; /investigate/escape-earth with no hydration error, a launch at 3.02 km/s rising 260 km and falling back; Phi Diagnose from /mission/escape-from-earth?demo=1 (four planets wrong, a typed reason answered at once with "When to stop"); /phi-investigates (500 J first test, then 5,000 against 50,000 and 10,000 against 200,000 J, and ×2, ×2, ×4); the rover race (36 moves and 126 against 38 and 93, 33 saved); the braking film plays with captions; the gravity laboratory reaches its prediction step. No console errors on any of these pages.

Not checked on the live site: signing in, a real phone.

Known and not fixed in this release: in step 4 of Escape from Earth the "two students" panel is 529 px wide on a 375 px phone, so the page shows a little zoomed out (everything is still there). A two-line fix waits on the local branch `phone-two-students` (`1cd9eee`) for its own yes.
