
### all: 34 with one mistake, 2 with two, 46 of no kind, 56 right

| Way | Right | Useful question | Misleading | Not known | Two mistakes: useful, partly, misleading | No kind: named | Right programs accused | Right when it names one | Macro F1 |
|---|---|---|---|---|---|---|---|---|---|
| rules | 24 (71%) | 0 | 3 | 7 | 0, 1, 1 | 28 | 0 | 24 of 27 | 0.35 |
| active engine | 15 (44%) | 3 | 2 | 14 | 1, 0, 0 | 5 | 0 | 15 of 17 | 0.38 |
| active engine with model | 15 (44%) | 7 | 6 | 6 | 2, 0, 0 | 36 | 0 | 15 of 17 | 0.38 |
| logistic regression, run | 12 (35%) | 0 | 2 | 20 | 0, 2, 0 | 34 | 0 | 12 of 14 | 0.23 |
| logistic regression, code | 6 (18%) | 0 | 13 | 15 | 0, 1, 0 | 20 | 0 | 6 of 19 | 0.11 |
| logistic regression, both | 12 (35%) | 0 | 8 | 14 | 0, 2, 0 | 35 | 0 | 12 of 20 | 0.22 |
| linear SVM, run | 22 (65%) | 0 | 12 | 0 | 0, 2, 0 | 46 | 0 | 22 of 34 | 0.35 |
| linear SVM, code | 9 (26%) | 0 | 25 | 0 | 0, 2, 0 | 46 | 0 | 9 of 34 | 0.13 |
| linear SVM, both | 18 (53%) | 0 | 16 | 0 | 0, 2, 0 | 46 | 0 | 18 of 34 | 0.32 |
| random forest, run | 12 (35%) | 0 | 2 | 20 | 0, 1, 0 | 5 | 0 | 12 of 14 | 0.23 |
| random forest, code | 4 (12%) | 0 | 6 | 24 | 0, 1, 0 | 8 | 0 | 4 of 10 | 0.11 |
| random forest, both | 11 (32%) | 0 | 1 | 22 | 0, 1, 0 | 1 | 0 | 11 of 12 | 0.22 |
| extra trees, run | 12 (35%) | 0 | 1 | 21 | 0, 1, 0 | 5 | 0 | 12 of 13 | 0.23 |
| extra trees, code | 3 (9%) | 0 | 11 | 20 | 0, 1, 0 | 16 | 0 | 3 of 14 | 0.09 |
| extra trees, both | 14 (41%) | 0 | 1 | 19 | 0, 1, 0 | 3 | 0 | 14 of 15 | 0.25 |
| gradient boosting, run | 14 (41%) | 0 | 11 | 9 | 0, 0, 1 | 41 | 0 | 14 of 25 | 0.31 |
| gradient boosting, code | 13 (38%) | 0 | 21 | 0 | 0, 2, 0 | 44 | 0 | 13 of 34 | 0.19 |
| gradient boosting, both | 16 (47%) | 0 | 11 | 7 | 0, 1, 1 | 40 | 0 | 16 of 27 | 0.35 |

### v3/frozen.txt: 34 with one mistake, 2 with two, 46 of no kind, 56 right

| Way | Right | Useful question | Misleading | Not known | Two mistakes: useful, partly, misleading | No kind: named | Right programs accused | Right when it names one | Macro F1 |
|---|---|---|---|---|---|---|---|---|---|
| rules | 24 (71%) | 0 | 3 | 7 | 0, 1, 1 | 28 | 0 | 24 of 27 | 0.35 |
| active engine | 15 (44%) | 3 | 2 | 14 | 1, 0, 0 | 5 | 0 | 15 of 17 | 0.38 |
| active engine with model | 15 (44%) | 7 | 6 | 6 | 2, 0, 0 | 36 | 0 | 15 of 17 | 0.38 |
| logistic regression, both | 12 (35%) | 0 | 8 | 14 | 0, 2, 0 | 35 | 0 | 12 of 20 | 0.22 |

### new problems: 12 with one mistake, 0 with two, 6 of no kind, 24 right

| Way | Right | Useful question | Misleading | Not known | Two mistakes: useful, partly, misleading | No kind: named | Right programs accused | Right when it names one | Macro F1 |
|---|---|---|---|---|---|---|---|---|---|
| rules | 7 (58%) | 0 | 2 | 3 | 0, 0, 0 | 6 | 0 | 7 of 9 | 0.30 |
| active engine | 3 (25%) | 1 | 1 | 7 | 0, 0, 0 | 1 | 0 | 3 of 4 | 0.18 |
| active engine with model | 3 (25%) | 4 | 3 | 2 | 0, 0, 0 | 5 | 0 | 3 of 4 | 0.18 |
| logistic regression, both | 3 (25%) | 0 | 5 | 4 | 0, 0, 0 | 5 | 0 | 3 of 8 | 0.13 |

### Pass mark 2: one kind named, over programs of all groups, and it is the label

- rules: 24 of 57 (42.1%)
- active engine: 15 of 17 (88.2%)
- active engine with model: 15 of 17 (88.2%)

### Paired, all programs
- right or useful: active engine only 6, rules only 11, exact McNemar p = 0.33
- misleading, accused or named without a kind: active engine only 2, rules only 27, exact McNemar p = 0.0000016
- right or useful: active engine with model only 5, active engine only 0, exact McNemar p = 0.063
- misleading, accused or named without a kind: active engine with model only 35, active engine only 0, exact McNemar p = 5.8e-11

### Precision and recall by kind, active engine, one mistake

| Kind | Programs | Right | Offered in a question | Named wrongly for others |
|---|---|---|---|---|
| factor | 13 | 4 | 2 | 1 |
| power | 7 | 6 | 1 | 0 |
| part | 4 | 3 | 0 | 0 |
| units | 3 | 1 | 0 | 0 |
| brackets | 0 | 0 | 0 | 1 |
| special | 6 | 1 | 0 | 0 |
| unused | 0 | 0 | 0 | 0 |
| swapped | 1 | 0 | 0 | 0 |

- Tests needed until no further test helps: median 1, most 2, of 15 to 62 available
- Time for one diagnosis without running the program: rules 0.7 ms, active engine 11.4 ms
- Calibration of logistic regression, both: share 0 to 0.4: 0 right of 2; share 0.4 to 0.6: 5 right of 12; share 0.6 to 0.8: 2 right of 10; share 0.8 to 1: 10 right of 10

### Every miss of the active engine

- v3/frozen.txt 1 kinetic-energy: power+factor, unknown
- v3/frozen.txt 6 kinetic-energy: factor, unknown
- v3/frozen.txt 17 braking-distance: swapped, misleading (brackets)
- v3/frozen.txt 40 latest-brake: none, named (brackets, power)
- v3/frozen.txt 46 latest-brake: none, named (swapped, unused)
- v3/frozen.txt 51 clear-the-wall: special, unknown
- v3/frozen.txt 52 clear-the-wall: special, unknown
- v3/frozen.txt 57 clear-the-wall: special, unknown
- v3/frozen.txt 59 clear-the-wall: special, unknown
- v3/frozen.txt 67 sprint-energy: factor, unknown
- v3/frozen.txt 82 safe-speed: none, named (part, swapped)
- v3/frozen.txt 84 safe-speed: part, unknown
- v3/frozen.txt 89 wet-road: none, named (special, unused, part, swapped)
- v3/frozen.txt 101 spring: factor, unknown
- v3/frozen.txt 102 spring: factor, unknown
- v3/frozen.txt 103 spring: none, named (unused, swapped)
- v3/frozen.txt 104 spring: factor, unknown
- v3/frozen.txt 106 spring: special, unknown
- v3/frozen.txt 107 spring: factor, unknown
- v3/frozen.txt 131 warm-water: units, unknown
- v3/frozen.txt 132 warm-water: units, misleading (factor)
- v3/frozen.txt 136 warm-water: factor, unknown
