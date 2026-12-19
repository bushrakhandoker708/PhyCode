# PhyCode design: Botanical Academia

Taken from the owner's sunflower photo. The photo is a reference only and is not in the project. The pictures are original work, made by the scripts in `art/`.

## Colours
| Name | Colour | Used for |
|---|---|---|
| Deep espresso | #151105 | Page ground, code, text on gold |
| Panel olive | #272514 | Raised sheets |
| Antique olive | #353420 | Quiet buttons, chips |
| Forest leaf | #3D4129 | Finished steps |
| Faded parchment | #A79869 | Fine lines, line numbers |
| Warm manuscript | #F4EACD | Headings and main text |
| Natural linen | #CCC29F | Supporting text |
| Sunflower gold | #E2C040 | Main action, links, the italic line |
| Petal light | #F1DA5B | Hover, numbers in code |
| Light sage | #BEC892 | Measurements, strings in code |
| Terracotta light | #F4A684 | Errors |

Gold is for one main action on a screen. Text needs 4.5:1 on the brightest part of its ground, or 3:1 at 24 px and larger.

## Type
- Cormorant Garamond 600 for headings, its italic for one line of emphasis.
- DM Sans for text, menus, buttons and labels.
- IBM Plex Mono for code and measured numbers.

All three are in `lab/vendor` with their licences (OFL). No font comes from another site.

## Texture and light
1. Painted plaster wall (`public/art/wall.webp`).
2. A dark wash, so text stays readable.
3. Paper grain (`public/art/grain.webp`), blended with soft light.
4. Late sun from the upper right, the same in the flower, the wall and the planet.
5. Warm brown shadows and thin parchment lines.

Long text, code and forms sit on calmer ground.

## Mark
A seed spiral at the golden angle inside one open orbit, with one planet. One colour, vector, `public/icon.svg`.

## The flower on the opening page
Seed n turns n × 137.5° and sits c√n from the centre. The slider changes the turn by a small amount and the gaps appear. This is a rule of growth, not of gravity, and the page does not connect the two.

## The orbit picture
Saturn, its flattening and its rings are to scale, seen from 24° above the rings. The satellite is drawn larger. Distance, speed and period come from point-mass gravity with GM = 37,931,206 km³/s² and a radius of 60,268 km. It is an illustration with real numbers; the Gravity Lab keeps its own engine and units.

## Make the artwork again
`blender -b --factory-startup -P art/sunflower.py -- <flower|wall|planet|saturn|probe> <wide|tall> <width> <samples> <out.png>`, then `python art/grain.py <out.webp>`. The site uses WebP copies.
