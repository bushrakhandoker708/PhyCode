# PhyCode design: Botanical Academia

Taken from the owner's sunflower photo. The photo is a reference only and is not in the project. The pictures are original work, made by the scripts in `art/`.

## Colours
| Name | Colour | Used for |
|---|---|---|
| Olive shadow | #17190F | Page ground, code, text on gold |
| Botanical olive | #252819 | Raised sheets |
| Moss | #343824 | Quiet buttons, chips |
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
- Cormorant Garamond 600 for headings, its italic for one line of emphasis.
- DM Sans for text, menus, buttons and labels.
- IBM Plex Mono for code and measured numbers.

All three are in `lab/vendor` with their licences (OFL). No font comes from another site.

## Texture and light
1. An olive wall with one band of sun from the upper right (`public/art/wall.webp`).
2. A shade in front of it. Each kind of page holds back a different amount of sun (`.wall` in `globals.css`): entrance, desk, profile, reading. The code page has a flat ground.
3. Woven canvas (`public/art/grain.webp`), blended with soft light.
4. Soft shadows only under the flower, Saturn and the fallen petals.

No smoke, no brown clouds, no hard edge between sections.

Long text, code and forms sit on calmer ground.

## Mark
A seed spiral at the golden angle inside one open orbit, with one planet. One colour, vector, `public/icon.svg`.

## The flower on the opening page
Seed n turns n × 137.507764…° and sits c√n from the centre. The code keeps the golden angle at full precision; 137.5° on the slider is its own value, 55/144 of a turn. Near the golden angle the seeds spread remarkably evenly. Real flowers vary. This is a rule of growth, not of gravity, and the page does not connect the two.

## The orbit picture
Saturn, its flattening and its rings are to scale, seen from 24° above the rings. The satellite is drawn larger. Distance, speed and period come from point-mass gravity with GM = 37,931,206 km³/s² and a radius of 60,268 km. It is an illustration with real numbers; the Gravity Lab keeps its own engine and units.

## Make the artwork again
`blender -b --factory-startup -P art/sunflower.py -- <flower|wall|planet|saturn|probe|fallen> <wide|tall> <width> <samples> <out.png>`, then `python art/grain.py <out.webp>`. The site uses WebP copies.
