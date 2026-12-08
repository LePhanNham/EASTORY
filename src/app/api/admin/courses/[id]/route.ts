import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminCourseSchema } from "@/lib/validation/schemas";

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

  const parsed = adminCourseSchema.partial().safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Dữ liệu cập nhật không hợp lệ.");
  }

  const repo = getRepository();
  const updated = await repo.updateCourse(id, parsed.data);
  if (!updated) return jsonError("NOT_FOUND", "Không tìm thấy khóa học.", 404);
  return NextResponse.json({ course: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireStaffSession();
  if (error) return error;

  const { id } = await context.params;
  const repo = getRepository();
  const ok = await repo.deleteCourse(id);
  if (!ok) return jsonError("NOT_FOUND", "Không tìm thấy khóa học.", 404);
  return NextResponse.json({ ok: true });
}
