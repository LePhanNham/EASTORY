import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { isStaffRole } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";

export async function GET(
  req: Request,
  context: { params: Promise<{ lessonId: string }> }
) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { lessonId } = await context.params;
  const { searchParams } = new URL(req.url);
  const preview =
    searchParams.get("preview") === "true" && isStaffRole(ctx.profile.role);

  const repo = getRepository();
  const detail = await repo.getLessonDetail(ctx.profile.id, lessonId, preview);
  if (!detail) {
    return jsonError("NOT_FOUND", "Không tìm thấy bài học.", 404);
  }
  return NextResponse.json(detail);
}
