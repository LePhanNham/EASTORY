import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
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
    return NextResponse.json(result);
  } catch (err) {
    return jsonError(
      "SUBMIT_FAILED",
      err instanceof Error ? err.message : "Không thể chấm bài.",
      400
    );
  }
}
