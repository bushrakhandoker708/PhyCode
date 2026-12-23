# PhyCode design: Botanical Academia

Taken from the owner's sunflower photo. The photo is a reference only and is not in the project. The wall is the owner's picture. The flower, Saturn and the satellite are original work, made by `art/sunflower.py`.

## Colours
| Name | Colour | Used for |
|---|---|---|
| Olive shadow | #16160B | Page ground, code, text on gold |
| Botanical olive | #252514 | Raised sheets |
| Moss | #353620 | Quiet buttons, chips |
| Weathered olive, sage | #464A32, #66694B | Painted wall, large quiet figures |
| Aged linen | #ADA783 | Fine lines, line numbers |
| Parchment | #EFE4BF | Headings and main text |
| Light linen | #C8C19E | Supporting text |
| Sunflower gold | #E2B943 | Main action, links, the italic line |
| Lit gold | #F1D875 | Hover, numbers in code |
| Light sage | #BEC892 | Measurements, strings in code |
| Terracotta light | #F4A684 | Errors |

Gold is for one main action on a screen. Text needs 4.5:1 on the brightest part of its ground, or 3:1 at 24 px and larger.

## Type
- Italiana for headings, the logo and quotations (the owner's choice, 19 Dec 2026). It has one weight and no italic, so emphasis is gold, and a 0.4px outline keeps small sizes readable. Small captions use DM Sans instead.
- DM Sans for text, menus, buttons and labels.
- IBM Plex Mono for code and measured numbers.

All three are in `lab/vendor` with their licences (OFL). No font comes from another site.

## Texture and light
The wall is a painting the owner supplied for PhyCode on 19 December 2026 (a canvas with one beam of sun). It is used as it is, not imitated with CSS or noise. `art/compose.py` makes the web copies:

1. `wall.webp`: the painting, used where the words stand on its dark side (404 page on a wide screen).
2. `wall-quiet.webp`: the same fibres and pigment with less light, for every page with much text. `.wall` in `globals.css` gives each kind of page its own part and shade.
3. `sunflower.webp`, `sunflower-tall.webp`, and `sunflower-still.webp` for the account pages: the flower standing in front of the painting. The shadow falls on the painted wall and the canvas fibres run through the petals.

Nothing else is laid over it. Soft shadows sit only under the flower, Saturn and the fallen petals.

No smoke, no brown clouds, no hard edge between sections.

Long text, code and forms sit on calmer ground.

## Mark
A seed spiral at the golden angle inside one open orbit, with one planet. One colour, vector, `public/icon.svg`.

## The flower on the opening page
Seed n turns n × 137.507764…° and sits c√n from the centre. The code keeps the golden angle at full precision; 137.5° on the slider is its own value, 55/144 of a turn. Near the golden angle the seeds spread remarkably evenly. Real flowers vary. This is a rule of growth, not of gravity, and the page does not connect the two.

## The orbit picture
Saturn, its flattening and its rings are to scale, seen from 24° above the rings. The satellite is drawn larger. Distance, speed and period come from point-mass gravity with GM = 37,931,206 km³/s² and a radius of 60,268 km. It is an illustration with real numbers; the Gravity Lab keeps its own engine and units.

## Make the artwork again
`blender -b --factory-startup -P art/sunflower.py -- <flower|planet|saturn|probe|fallen> <wide|tall|still> <width> <samples> <out.png>`, then `python art/compose.py <wall.png> <flower-wide.png> <flower-tall.png> <flower-still.png> public/art`. The owner keeps the original of the wall.
