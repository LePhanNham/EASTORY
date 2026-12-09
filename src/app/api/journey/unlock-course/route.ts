import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { awardRpgProgressAndSeal } from "@/lib/signature/passport-service";

const unlockSchema = z.object({
  courseId: z.string().min(1),
});

export async function POST(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = unlockSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Thiếu courseId.");
  }

  const repo = getRepository();
  const unlockedLessonId = await repo.unlockCourse(
    ctx.profile.id,
    parsed.data.courseId
  );
  if (!unlockedLessonId) {
    return jsonError("NOT_FOUND", "Không tìm thấy bài học đầu tiên của khóa này.", 404);
  }

  const newlyUnlockedSeal = await awardRpgProgressAndSeal({
    userId: ctx.profile.id,
    languageCode: parsed.data.courseId.includes("-zh-") ? "zh" : "ja",
    culturalDelta: 4,
    unlockRefType: "course",
    unlockRefId: parsed.data.courseId,
  });

  return NextResponse.json({ ok: true, unlockedLessonId, newlyUnlockedSeal });
}
