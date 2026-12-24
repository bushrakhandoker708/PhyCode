import Link from "next/link";
import React from "react";
import { primaryAction } from "@/components/Feedback/StatusPanel";
import { TEXT_LINK } from "@/components/Learn/LearnFrame";
import { BrakingStory } from "@/components/Lessons/Braking";
import { EnergyStory } from "@/components/Lessons/Energy";
import { SearchStory } from "@/components/Lessons/Search";
import type { StoryProps } from "@/components/Lessons/types";
import { lessonPath } from "@/learn/lessons";

export interface ExplainerProps {
  onDone?: () => void;
}
/** The story of a model lesson beside a problem, with the way to the whole lesson. */
const short = (id: string, lesson: string, Story: React.FC<StoryProps>) =>
  function Short({ onDone }: ExplainerProps) {
    return (
      <div className="space-y-4" data-testid={`explainer-${id}`}>
        <Story />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {onDone && <button type="button" className={primaryAction} onClick={onDone} data-testid="explainer-done">Got it</button>}
          <Link href={lessonPath(lesson)} className={TEXT_LINK}>Open the whole lesson</Link>
        </div>
      </div>
    );
  };
export const Energy = short("energy", "kinetic-energy", EnergyStory);
export const Braking = short("braking", "braking", BrakingStory);
export const BinarySearch = short("binary-search", "binary-search", SearchStory);
