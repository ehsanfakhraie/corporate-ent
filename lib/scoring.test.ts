import { describe, expect, it } from "vitest";

import { questions } from "@/lib/questionnaire";
import { calculateScores, type AnswerMap } from "@/lib/scoring";
import { parseSubmission, SubmissionValidationError } from "@/lib/submission";

describe("questionnaire scoring", () => {
  it("calculates each dimension using only answered questions", () => {
    const answers: AnswerMap = {};
    for (const question of questions) answers[question.id] = null;
    const leadership = questions.filter((question) => question.dimension === "leadership");
    answers[leadership[0].id] = 6;
    answers[leadership[1].id] = 3;

    const scores = calculateScores(answers);
    expect(scores.leadership).toEqual({ answeredCount: 2, rawScore: 9, percentage: 75 });
    expect(scores.environment.percentage).toBeNull();
  });
});

describe("submission validation", () => {
  const validBody = () => ({
    clientSubmissionId: "3d6f0a76-278a-4fa8-9fe7-cdf2c7385fb7",
    respondent: { fullName: "سارا احمدی", organization: "سازمان نمونه", role: "مدیر" },
    startedAt: new Date().toISOString(),
    answers: questions.map((question) => ({ questionId: question.id, score: 4 })),
  });

  it("normalizes and scores a complete payload", () => {
    const parsed = parseSubmission(validBody());
    expect(parsed.answers).toHaveLength(125);
    expect(parsed.answeredCount).toBe(125);
    expect(parsed.scores.strategy.percentage).toBe(66.7);
  });

  it("rejects missing or out-of-range answers", () => {
    const body = validBody();
    body.answers[0].score = 9;
    expect(() => parseSubmission(body)).toThrow(SubmissionValidationError);
  });
});
