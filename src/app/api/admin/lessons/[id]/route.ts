import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminLessonSchema } from "@/lib/validation/schemas";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireStaffSession();
  if (error) return error;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = adminLessonSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Dữ liệu cập nhật Lesson không hợp lệ.");
  }

  const repo = getRepository();
  const updated = await repo.updateLesson(id, parsed.data);
  if (!updated) return jsonError("NOT_FOUND", "Không tìm thấy bài học.", 404);
  return NextResponse.json({ lesson: updated });
}
