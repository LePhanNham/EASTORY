import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminLessonSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const { error } = await requireStaffSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = adminLessonSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu Lesson không hợp lệ."
    );
  }

  const repo = getRepository();
  const lesson = await repo.createLesson(parsed.data);
  return NextResponse.json({ lesson }, { status: 201 });
}
