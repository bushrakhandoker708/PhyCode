import type { TestCase as RunnableCase } from "@/lib/judge0";

export interface ISettings {
  fontSize: string;
  settingsModalIsOpen: boolean;
  dropdownIsOpen: boolean;
  languageId: number;
}

export interface TestCase extends RunnableCase {
  id: string;
  img?: string;
}

/** A problem as the pages use it, after src/pages/problems/[pid].tsx has cleaned the stored data. */
export interface Problem {
  id: string;
  title: string;
  difficulty: string;
  category: string;
  constraints: string;
  dislikes: number;
  likes: number;
  order: number;
  examples: TestCase[];
  problemStatement: string;
  starterCode: string;
  dsaTag: string[];
  phyTag: string[];
}
