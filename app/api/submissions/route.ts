import { NextResponse } from "next/server";
import { MongoServerError } from "mongodb";

import { getDatabase } from "@/lib/mongodb";
import {
  parseSubmission,
  SubmissionValidationError,
} from "@/lib/submission";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parsed = parseSubmission(await request.json());
    const database = await getDatabase();
    const collection = database.collection("questionnaire_submissions");

    await collection.createIndex({ clientSubmissionId: 1 }, { unique: true });
    await collection.createIndex({ submittedAt: -1 });

    const submittedAt = new Date();
    const result = await collection.updateOne(
      { clientSubmissionId: parsed.clientSubmissionId },
      {
        $setOnInsert: {
          ...parsed,
          submittedAt,
          schemaVersion: 1,
        },
      },
      { upsert: true },
    );

    return NextResponse.json({
      ok: true,
      duplicate: result.upsertedCount === 0,
      submissionId: parsed.clientSubmissionId,
      submittedAt: submittedAt.toISOString(),
      scores: parsed.scores,
    });
  } catch (error) {
    if (error instanceof SubmissionValidationError) {
      return NextResponse.json({ ok: false, message: error.message }, { status: 400 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { ok: false, message: "بدنه درخواست نامعتبر است." },
        { status: 400 },
      );
    }
    if (error instanceof MongoServerError && error.code === 11000) {
      return NextResponse.json({ ok: true, duplicate: true }, { status: 200 });
    }

    console.error("Submission failed", error);
    return NextResponse.json(
      { ok: false, message: "ثبت پاسخ‌ها انجام نشد. لطفاً دوباره تلاش کنید." },
      { status: 500 },
    );
  }
}
