# Phi: what works and what does not yet

State of 26 December 2026. Everything here is in the local version. The public site shows it only after a release. `NEXT_PUBLIC_QUILL=1` turns the bird, the greeting and the game on. Without it Phi is the earlier gold sign, with the same answers.

## Works

| What | How it was checked |
| --- | --- |
| A tap on Phi opens the conversation. A newcomer gets a greeting and three ways: ask about this page, play with Phi, surprise me. Nobody is spoken to without asking for it. | Browser, 320, 390, 768 and 1440 px |
| **Catch the spark.** Drag it with a mouse or a finger, move it with the arrow keys or four buttons, or press "Fly the spark". Phi follows a little late and its feather draws a gold line. | Browser with mouse, touch events and keyboard; `tests/play.mjs` |
| The game changes nothing: no run, no submission, no attempt, no paid question. A pointer that is taken away ends the drag. The page does not scroll under the finger. | Browser: requests counted, cancelled drag, scroll position before and after |
| With reduced motion there is no flight: the finished line is shown at once. | Browser |
| "Try a real throw" opens the projectile experiment with its 32 m target. "Back to where you were" returns. A page that reports unsaved work asks before it is left. A code draft in the problem workspace is still there afterwards. | Browser; the question about unsaved work is the one that existed before |
| A recorded voice, off until it is turned on. It reads 64 fixed texts. It stops when Phi is closed, when the page changes and when Stop is pressed. | Browser; `tests/starters.mjs` |
| Any other answer is text. The voice of the device can read it, under its own name and only after a press. | Browser |
| Phi's beak follows the loudness of the recording. | Browser |
| Short lines beside the braking, rocket and energy experiments. A line about a result appears only after the simulation or the code check gave that result. | Browser on desktop; `tests/starters.mjs` |
| Films: pause, ask, compare two drives and go on at the same second in the braking film. Every film on the films page has one moment for Phi. | Browser; `tests/moments.mjs` fails for a film without one |
| In a test question that is still open there is no game, no surprise, no voice and no hint. | Browser, one chapter review |

## The living Phi (26 December, late)

`NEXT_PUBLIC_PHI_ALIVE=1`, together with `NEXT_PUBLIC_QUILL=1`, puts a Phi that can be touched on the pages, outside the conversation. Both are off by default.

| What | How it was checked |
| --- | --- |
| Head, face, crest, tail, wing and belly answer to a touch, a stroke or a pull. Phi follows the pointer. | Browser at 1440 x 860 and 390 x 844; keyboard with Enter and the arrow keys |
| Carried, it hangs from the point that is held, swings, falls and bounces once, softly. | Browser; the swing in `tests/alive.mjs` |
| Jumps on Earth, Moon and Mars with the same 3 m/s, at one scale and in real time: 0.46 m and 0.61 s, 2.78 m and 3.70 s, 1.21 m and 1.62 s. Phi counts as 1 m tall. The camera goes further back, and the page says so. | `tests/alive.mjs`, and the physics engine gives the same numbers; Earth and Moon seen in the browser |
| The page behind is dimmed and keeps its place. Tab stays with Phi, Escape goes back to the button. | Browser, both sizes |
| It catches the spark, at the latest after two misses. It sleeps after about a minute without a touch and wakes at one. | Browser, both sizes |
| With reduced motion it stands still, jumps are shown as their result, and there is no spark. | Browser |
| In its corner it keeps off buttons, fields and lines of text. | Home page, six places, both sizes |
| It stays away from laboratories, investigations, problems, practice, films, sign-in and registration, where the flat Phi stays. | One laboratory page in the browser; the others by the list in `PhiPanel.tsx` |
| Frame time on the computer it was built on, development version: 7 ms in the corner, 14 ms while playing, 21 ms at worst. | 150 frames each |
| Loading screen of the home page: once per visit, 1 to 5 seconds, ends with a press or a key, and ends by itself when pictures never arrive. | Browser |
| Beak and head follow the real sound of a recording. Ten small sounds are calculated in `src/phi/chirp.ts` and are heard only with the voice switched on. | Browser; `tests/alive.mjs` |
| Never two recorded sentences at once, and silence after Escape, after leaving the page and when the tab is hidden. | Browser, eight quick jumps, 27 December |
| Escape gives the keyboard focus back to Phi's button, also while the living Phi is still loading. | Browser at 320, 390 and 1366 px, 27 December |
| Where 3D is missing, "Play with Phi" opens the flat play stage. | Browser with WebGL blocked, 27 December |
| From the jump view, Talk and then "Ask Phi" opens the conversation with its greeting and questions. | Browser at 320, 390 and 1366 px, 27 December |

Limits: the body is made of rigid parts, so nothing is soft skin. The small talk is a fixed set of written answers and not a language model; other questions go to the ordinary Phi. Six short sounds are only text. No person has listened to all the new recordings. Not tried on a real phone, nor on a slow computer.

## Not built

- Talking to Phi with a microphone. Phi does not recognise speech.
- Bengali speech. Bengali answers are text, or the voice of the device where it has one.
- A Phi that knows the scene in every film. Only the braking film has that. The others have one moment and one checked question.
- Moves of Phi inside the 3D laboratory
- A check of every page of the site with Phi open
- A check on a real phone. Phone sizes were tried in a desktop browser with touch events.

## Going back

- The earlier voice: set `"folder": "v1"` in `public/phi-voice/profile.json`.
- No living Phi, but everything else: leave out `NEXT_PUBLIC_PHI_ALIVE` and build again.
- No bird, greeting, game or loading screen: leave out `NEXT_PUBLIC_QUILL` and build again.
- The public site now is commit `a857606`. The release before it has the tag `rollback-live-5256018`.
