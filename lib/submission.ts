import { questions, questionnaire, type Score } from "@/lib/questionnaire";
import { calculateScores, type AnswerMap } from "@/lib/scoring";

export type Respondent = {
  fullName: string;
  organization: string;
  role: string;
};

export type SubmissionPayload = {
  clientSubmissionId: string;
  respondent: Respondent;
  answers: Array<{ questionId: string; score: Score | null }>;
  startedAt: string;
};

export class SubmissionValidationError extends Error {}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function cleanText(value: unknown, field: string, maxLength: number, required = true) {
  if (typeof value !== "string") {
    throw new SubmissionValidationError(`${field} نامعتبر است.`);
  }
  const cleaned = value.trim().replace(/\s+/g, " ");
  if (required && cleaned.length < 2) {
    throw new SubmissionValidationError(`${field} را کامل وارد کنید.`);
  }
  if (cleaned.length > maxLength) {
    throw new SubmissionValidationError(`${field} بیش از حد طولانی است.`);
  }
  return cleaned;
}

export function parseSubmission(input: unknown) {
  if (!input || typeof input !== "object") {
    throw new SubmissionValidationError("اطلاعات ارسال‌شده نامعتبر است.");
  }

  const body = input as Record<string, unknown>;
  const respondentInput = body.respondent as Record<string, unknown> | undefined;
  if (!respondentInput) {
    throw new SubmissionValidationError("مشخصات پاسخ‌دهنده وارد نشده است.");
  }

  const clientSubmissionId = cleanText(
    body.clientSubmissionId,
    "شناسه ثبت",
    64,
  );
  if (!uuidPattern.test(clientSubmissionId)) {
    throw new SubmissionValidationError("شناسه ثبت نامعتبر است.");
  }

  const respondent: Respondent = {
    fullName: cleanText(respondentInput.fullName, "نام و نام خانوادگی", 100),
    organization: cleanText(respondentInput.organization, "نام سازمان", 150),
    role: cleanText(respondentInput.role ?? "", "سمت", 100, false),
  };

  if (!Array.isArray(body.answers) || body.answers.length !== questions.length) {
    throw new SubmissionValidationError("پاسخ همه پرسش‌ها مشخص نشده است.");
  }

  const answerById = new Map<string, Score | null>();
  for (const item of body.answers) {
    if (!item || typeof item !== "object") {
      throw new SubmissionValidationError("یکی از پاسخ‌ها نامعتبر است.");
    }
    const answer = item as { questionId?: unknown; score?: unknown };
    if (typeof answer.questionId !== "string" || answerById.has(answer.questionId)) {
      throw new SubmissionValidationError("شناسه یکی از پاسخ‌ها نامعتبر است.");
    }
    if (
      answer.score !== null &&
      (!Number.isInteger(answer.score) || Number(answer.score) < 1 || Number(answer.score) > 6)
    ) {
      throw new SubmissionValidationError("امتیاز یکی از پاسخ‌ها نامعتبر است.");
    }
    answerById.set(answer.questionId, answer.score as Score | null);
  }

  const answers: AnswerMap = {};
  for (const question of questions) {
    if (!answerById.has(question.id)) {
      throw new SubmissionValidationError("پاسخ یکی از پرسش‌ها وجود ندارد.");
    }
    answers[question.id] = answerById.get(question.id) ?? null;
  }

  const startedAt = new Date(cleanText(body.startedAt, "زمان شروع", 40));
  if (Number.isNaN(startedAt.getTime())) {
    throw new SubmissionValidationError("زمان شروع نامعتبر است.");
  }

  const scores = calculateScores(answers);
  const answeredCount = Object.values(answers).filter(
    (answer) => typeof answer === "number",
  ).length;

  return {
    clientSubmissionId,
    questionnaireId: questionnaire.id,
    questionnaireVersion: questionnaire.version,
    respondent,
    answers: questions.map((question) => ({
      questionId: question.id,
      score: answers[question.id],
      dimension: question.dimension,
    })),
    answeredCount,
    skippedCount: questions.length - answeredCount,
    scores,
    startedAt,
  };
}
