/**
 * The short tests of the learning challenge. Pre and post ask about the same four ideas with different questions of similar difficulty.
 * Scores are computed from the stored answers with these keys, never by a language model and never from a score the browser sends.
 */
export interface Question {
  id: string;
  idea: "monotonic" | "interval" | "minimum" | "stopping";
  ask: string;
  options: string[];
  right: number;
}

export const PRE: Question[] = [
  {
    id: "pre-monotonic", idea: "monotonic",
    ask: "A ball is dropped from different heights. It breaks from 3 m upward, and never below 3 m. Can you search for the lowest breaking height by halving?",
    options: ["Yes, because once it breaks at a height it breaks at every greater height", "No, halving only works for whole numbers", "Only if you test every height first"],
    right: 0,
  },
  {
    id: "pre-interval", idea: "interval",
    ask: "You know the ball survives at 1 m and breaks at 9 m. It breaks at 5 m. Where is the lowest breaking height now?",
    options: ["Between 5 m and 9 m", "Between 1 m and 5 m", "Exactly at 5 m"],
    right: 1,
  },
  {
    id: "pre-minimum", idea: "minimum",
    ask: "Your search finds that the ball breaks at 4 m. Is 4 m the answer to \"the lowest breaking height\"?",
    options: ["Yes, it breaks there", "Not yet, a lower height might also break it", "No, the answer is always the middle of the range"],
    right: 1,
  },
  {
    id: "pre-stopping", idea: "stopping",
    ask: "You want the lowest breaking height to within 1 cm. When can the search stop?",
    options: ["When the gap between the highest safe and the lowest breaking height is under 1 cm", "After exactly 10 tests", "As soon as the ball breaks once"],
    right: 0,
  },
];

export const POST: Question[] = [
  {
    id: "post-monotonic", idea: "monotonic",
    ask: "A heater warms a room. Above some power the room passes 20 °C, and more power always makes it warmer. Can you find the smallest power that passes 20 °C by halving?",
    options: ["Only by testing every power", "No, temperatures are not whole numbers", "Yes, because more power never makes it colder"],
    right: 2,
  },
  {
    id: "post-interval", idea: "interval",
    ask: "100 W is too little and 900 W is enough. 500 W is too little. Where is the smallest power that is enough?",
    options: ["Between 100 W and 500 W", "Between 500 W and 900 W", "Exactly 500 W"],
    right: 1,
  },
  {
    id: "post-minimum", idea: "minimum",
    ask: "Your search finds that 700 W is enough. What is still unknown?",
    options: ["Whether a smaller power is also enough", "Whether 700 W is enough", "Nothing, 700 W is the answer"],
    right: 0,
  },
  {
    id: "post-stopping", idea: "stopping",
    ask: "You need the smallest power to within 5 W. When can the search stop?",
    options: ["When one test says enough", "When the gap between too little and enough is under 5 W", "After 5 tests"],
    right: 1,
  },
];

export const scoreOf = (questions: Question[], answers: Record<string, number>) => questions.filter((q) => answers[q.id] === q.right).length;
