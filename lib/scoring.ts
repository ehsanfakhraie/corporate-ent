import {
  dimensionOrder,
  questions,
  type DimensionId,
  type Score,
} from "@/lib/questionnaire";

export type AnswerMap = Record<string, Score | null>;

export type DimensionScore = {
  answeredCount: number;
  rawScore: number;
  percentage: number | null;
};

export type ScoreSummary = Record<DimensionId, DimensionScore>;

export function calculateScores(answers: AnswerMap): ScoreSummary {
  const initial = Object.fromEntries(
    dimensionOrder.map((dimension) => [
      dimension,
      { answeredCount: 0, rawScore: 0, percentage: null },
    ]),
  ) as ScoreSummary;

  for (const question of questions) {
    const answer = answers[question.id];
    if (typeof answer !== "number") continue;

    const result = initial[question.dimension];
    result.answeredCount += 1;
    result.rawScore += answer;
  }

  for (const dimension of dimensionOrder) {
    const result = initial[dimension];
    result.percentage = result.answeredCount
      ? Number(((result.rawScore / (result.answeredCount * 6)) * 100).toFixed(1))
      : null;
  }

  return initial;
}
