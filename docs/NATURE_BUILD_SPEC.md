# The Mathematics of Nature: build spec

For the event window only: 20 December 2026, 17:00 UK or later. Nothing here is built yet. The painted flower, its seed layer and the one slider on the opening page existed before and are disclosed as prior work.

**Order.** PhyCode Verify comes first (`VERIFY_BUILD_SPEC.md`). Start this only when Verify passes its gate. If time is short, build step 1 alone: it is the same idea as Verify, told with the flower.

## Step 1: "Can rounding change nature?"
A controlled scenario, labelled as a simulated AI claim: "Using 137.5° is exactly the same as using the golden angle, for any number of seeds."

1. The student chooses Accept, Reject or Investigate.
2. The student picks a seed count: 100, 500, 1,000, 5,000 or their own (10,000 at most).
3. Both heads are drawn side by side, same count, same scale.
4. The student picks the experiment that can tell the two apart, and says why.
5. Only then the page explains.

Facts, checked by a separate calculation on 19 December (distances in units of c, where r = c√n):

| Seeds | Closest pair, 137.5° | Closest pair, golden | Last seed turned apart by |
|---|---|---|---|
| 100 | 1.602 | 1.602 | 0.78° |
| 1,000 | 1.549 | 1.602 | 7.76° |
| 5,000 | 1.026 | 1.602 | 38.8° |
| 10,000 | 0.723 | 1.602 | 77.6° |

- 144 × 137.5° = 19,800° = 55 full turns, so directions repeat every 144 seeds.
- 144 golden turns end 1.118° past 55 full turns. The golden angle never repeats exactly.
- 100 seeds cannot tell the two apart by eye. 5,000 can. Choosing a test with power is the lesson.
- A computer stores the golden angle as a rounded number too. Its error is about 10⁻¹⁴ degrees, far too small to see here. Say this in its own note.

## Step 2: The flower in five views
Nature, Geometry, Spirals, Equations, Code. One seed model (`src/components/Brand/phyllotaxis.ts`), one state, five ways to look.
- Controls: seed count, angle, seed size, scale, play, pause, one step, reset, compare.
- Presets: 90° (1/4), 120° (1/3), 135° (3/8), 137.5° (55/144), golden, 144° (2/5), 180° (1/2). The number of arms is the lower number of the fraction.
- Canvas, not SVG, above 1,000 seeds.

## Step 3: Spirals
Join n to n + 34, n + 55 and n + 89. Work out which steps are nearest neighbours at each radius; never print a fixed spiral count as a measurement. Say that real flowers differ: a 2016 study of 657 sunflowers found Fibonacci and other patterns (doi 10.1098/rsos.160091).

## Step 4: Measurements
Closest pair, mean and spread of nearest distances, repeated directions. Use a grid of cells, not all pairs. State the formula beside each number. Do not claim that one angle gives the densest packing in general.

## Step 5: Edit the Python
Reuse the Python runner of the Gravity Lab. The student edits the seven-line model and the picture follows.

## Link to Gravity Lab
Both use angles and distances from a centre. The causes are different: growth in one, gravity in the other. Never suggest that orbits follow the golden ratio.

## Tests
Independent Python check of the table above, the arm counts of every preset, keyboard use, reduced motion, 5,000 seeds drawn in under 100 ms on this computer.
