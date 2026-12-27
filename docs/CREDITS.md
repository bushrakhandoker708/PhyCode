# Credits and licences

This page gathers every outside asset and library that PhyCode ships. The detailed lists sit next to the files themselves: [public/flight/CREDITS.md](../public/flight/CREDITS.md) for the Escape Earth scene and [public/labs/CREDITS.md](../public/labs/CREDITS.md) for the laboratory worlds. If you find something missing here, it is a mistake, so please open an issue.

PhyCode's own licence: none has been chosen yet, so none is granted (see the README).

## 3D models, maps and sounds

| What | From | Licence |
|---|---|---|
| Earth, Mars, Moon and star maps | Solar System Scope, Solar Textures | CC BY 4.0 |
| Explorer Jupiter-C rocket | NASA / Michael D. Carbajal, NASA 3D Resources; partly remodelled | NASA media usage guidelines. NASA does not endorse PhyCode |
| Landsat 8, Mars Reconnaissance Orbiter | NASA 3D Resources | free to use, as NASA states there |
| Car Concept (the car and the crash car) | Khronos Group, glTF Sample Assets; changed | CC BY 4.0 |
| Skies, floors, textures and props (barrier, workshop, club, lake and others) | Poly Haven and ambientCG; changed | CC0 |
| Earth texture in the "Always falling" lesson | `earth_atmos_2048.jpg` from the three.js examples | MIT repository; the picture's own licence is not stated there |
| Metal and wood sounds | "100 CC0 metal and wood SFX" by rubberduck, OpenGameArt | CC0 |
| Everything else in the 3D scenes | original work for PhyCode, made with the scripts in `art/` | PhyCode |
| Phi's bird character (ten 2D poses in `public/quill/v1/`, and a 3D model) | made for PhyCode by the author with AI tools, from the author's own concept, in December 2026 | PhyCode |

## Fonts

| Font | Author | Licence |
|---|---|---|
| Italiana (headings) | Santiago Orozco | SIL Open Font License 1.1 (`lab/vendor/italiana-LICENSE`) |
| DM Sans (text) | The DM Sans Project Authors | SIL Open Font License 1.1 (`lab/vendor/dm-sans-LICENSE`) |
| IBM Plex Mono (code and numbers) | IBM | SIL Open Font License 1.1 (`lab/vendor/plex-mono-LICENSE`) |

## Libraries that run in the browser

| Library | Use | Licence |
|---|---|---|
| Skulpt | runs the learner's Python in the browser | MIT (`lab/vendor/LICENSE`) |
| three.js | the 3D scenes | MIT |
| CodeMirror | the code editor | MIT |
| Next.js, React | the site | MIT |
| Firebase JavaScript SDK | optional accounts and saved work | Apache 2.0 |

## AI models

| Model | Use | Licence |
|---|---|---|
| Phi Diagnose | a small text classifier trained for PhyCode with scikit-learn (BSD 3-Clause), exported to run in the browser | PhyCode |
| Kokoro-82M | the narration voice of the films and Phi's recorded answers (`public/phi-voice/v2`, the voice "Sunny" made from af_jessica; `v1` is the earlier voice), made on the developer's computer | Apache 2.0 |
| Kokoro-82M, voice af_heart | the narration of the "Always falling" lesson (`public/lessons/always-falling`) | Apache 2.0 |
| Gemma | compared in the evaluation and used for some replies on the developer's computer only; not used on the public site | Gemma Terms of Use |

## Science sources

Each investigation page lists the sources of its facts at its foot, for example the U.S. Geological Survey and NOAA on the rain page.

## How it was made

The code, tests and documents were written mostly by Claude Code sessions (Anthropic) on the author's instructions, directed and reviewed by the author. The test material for Phi was written with AI help, not by students.
