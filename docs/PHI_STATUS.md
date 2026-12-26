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

## Not built

- Other gestures: feather trail, orbit, wing tap, and rest and wake
- Talking to Phi with a microphone. Phi does not recognise speech.
- Bengali speech. Bengali answers are text, or the voice of the device where it has one.
- A Phi that knows the scene in every film. Only the braking film has that. The others have one moment and one checked question.
- Moves of Phi inside the 3D laboratory
- A check of every page of the site with Phi open
- A check on a real phone. Phone sizes were tried in a desktop browser with touch events.

## Going back

- The earlier voice: set `"folder": "v1"` in `public/phi-voice/profile.json`.
- No bird, greeting or game: leave out `NEXT_PUBLIC_QUILL` and build again.
- The public site now is commit `a857606`. The release before it has the tag `rollback-live-5256018`.
