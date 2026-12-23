# One student journey, recorded by `tests/journey.py`

1. Wrong code "1 / r*r" is tested. Phi: "Your code gives the same result for every r. Would you like to find out why?"
2. Diagnosis. Phi: "Python reads your line as (1 / r) * r At r = 4 your code gives 1. The equation gives 0.0625. When r doubles, the right result falls to a quarter. Which part of your line undoes the division?"
3. Experiment: the two curves beside each other, and the same input in both
4. The student names the cause. Phi: "Yes. That part is multiplied after the division, so it has to go under the line, inside brackets."
5. Correction "1 / (r*r)": You repaired it.
6. Flashcard from the student's own line: "I wrote: 1 / r*r
What is wrong with it, and how do I write it? / Division and multiplication are equally strong. Python does them from left to right, so only the first thing after / goes under the line.
Write: 1 / (r*r)"
7. Follow-up without help: "What does Python give?" Answer: "8". Right.
8. After a full reload the mistake, the card and the answer are still on the Review page

Saved in the browser after the reload:

```json
{
 "mistakes": [
  {
   "title": "Python divided before you wanted it to",
   "wrote": "1 / r*r",
   "repaired": true,
   "alone": "right",
   "help": 2
  }
 ],
 "cards": [
  {
   "front": "I wrote: 1 / r*r\nWhat is wrong with it, and how do I write it?",
   "due": "2026-12-19"
  }
 ],
 "answers": [
  {
   "question": "order-1",
   "concept": "expressions",
   "right": true,
   "first": true,
   "day": "2026-12-19"
  }
 ]
}
```

Console and page errors during the journey: none
