import source from "@/docs/corporate_entrepreneurship_audit_fa.json";

export type DimensionId =
  | "leadership"
  | "culture"
  | "structure"
  | "strategy"
  | "environment";

export type Score = 1 | 2 | 3 | 4 | 5 | 6;

export type Question = {
  id: string;
  name: string;
  number: number;
  text: string;
  type: "likert";
  required: false;
  dimension: DimensionId;
  dimensionLabel: string;
};

export type FlatQuestion = Question & {
  sectionId: string;
  sectionTitle: string;
  absoluteNumber: number;
};

export const questionnaire = source;

export const questions: FlatQuestion[] = source.sections.flatMap((section) =>
  section.questions.map((question, sectionIndex) => ({
    ...question,
    type: question.type as "likert",
    required: false as const,
    dimension: question.dimension as DimensionId,
    sectionId: section.id,
    sectionTitle: section.title,
    absoluteNumber:
      source.sections
        .slice(0, source.sections.findIndex((item) => item.id === section.id))
        .reduce((sum, item) => sum + item.questionCount, 0) +
      sectionIndex +
      1,
  })),
);

export const dimensionLabels: Record<DimensionId, string> = Object.fromEntries(
  source.dimensions.map((dimension) => [dimension.id, dimension.label]),
) as Record<DimensionId, string>;

export const dimensionOrder = source.dimensions.map(
  (dimension) => dimension.id as DimensionId,
);
