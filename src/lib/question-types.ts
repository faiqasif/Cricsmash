import type { QuestionType } from "@/lib/questions";

/** Four-option multiple-choice question types. The daily quiz treats them all like General Questions. */
export const CHOICE_QUESTION_TYPES: ReadonlySet<string> = new Set<QuestionType>(["general", "recent_match", "famous_match", "guess_match"]);

export function isChoiceQuestion(type: string | undefined) {
  return typeof type === "string" && CHOICE_QUESTION_TYPES.has(type);
}
