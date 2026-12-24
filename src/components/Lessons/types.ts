/** The opening picture of a lesson. `reveal` shows what happens after the prediction; `chosen` is the learner's answer. */
export interface OpenProps {
  reveal: boolean;
  chosen?: number;
}
export interface PlayProps {
  knobs: number[];
  set: (knobs: number[]) => void;
}
export interface StoryProps {
  onEnd?: () => void;
}
