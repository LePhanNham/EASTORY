import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { awardRpgProgressAndSeal } from "@/lib/signature/passport-service";
import { submitLessonSchema } from "@/lib/validation/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { lessonId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = submitLessonSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu nộp bài không hợp lệ."
    );
  }

  try {
    const repo = getRepository();
    const result = await repo.submitLesson(
      ctx.profile.id,
      lessonId,
      parsed.data.answers,
      parsed.data.durationSeconds
    );
    const newlyUnlockedSeal = await awardRpgProgressAndSeal({
      userId: ctx.profile.id,
      languageCode: result.updatedStats.language_code,
      reputationDelta: result.summary.accuracy >= 60 ? 6 : 2,
      toneDelta: result.summary.accuracy >= 80 ? 8 : 3,
      culturalDelta: 4,
    });
    return NextResponse.json({ ...result, newlyUnlockedSeal });
  } catch (err) {
    return jsonError(
      "SUBMIT_FAILED",
      err instanceof Error ? err.message : "Không thể chấm bài.",
      400
    );
  }
}
