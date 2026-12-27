# Release note: 27 December 2026

Status: **not live**. The public site stays on `a857606` until reakha says yes.

## Two versions to choose from

| | Candidate | Tested fallback |
| --- | --- | --- |
| Commit | `[NEWEST COMMIT, FILLED IN AFTER THE FINAL RUN]` | `1cace5f` |
| What it adds | Everything in the fallback, plus: the new home page, the rover race, the reaction-time answers, the touchable Phi, Phi's v3 voice and the arrows from the centre of mass | Phi's greeting and game, films with Phi's moment, the crashed car resting against the wall |
| Full browser suite, Quill on | `[RESULT]` | 119 of 120. T41 failed once because the sign-in form stayed a few seconds too long; it passed alone |
| Full browser suite, Quill off | `[RESULT]` | 114 of 120. T09, T41, T62 and T100 passed alone. T136 and T137 test the Play with Phi game, which only exists with Quill on |
| Node checks (`npm run test:learn`) | `[RESULT]` | all passed |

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
- Phi's reaction on a fallen rocket in the hero `[UNLESS THE 3D THREAD'S LAST COMMIT HAS IT]`

## How to go back

1. Fastest: in Vercel, promote the previous production deployment (`a857606`) again.
2. In git: `master` is `96bfdaa`; the tag `tester-a857606` marks the live version and `rollback-live-5256018` the one before it.
3. Keep the release but without the touchable Phi: remove `NEXT_PUBLIC_PHI_ALIVE` and redeploy. Without the bird and game too: also remove `NEXT_PUBLIC_QUILL`.
4. The new home page alone can be taken back by reverting its own commits: `a7db0ba`, `3378115`, `5d8e244`, `05aeaca`, `eef5b29` and `ff004b0` (newest first). They touch only the home page files and their tests.
