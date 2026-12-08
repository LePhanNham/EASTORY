import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminExerciseSchema } from "@/lib/validation/schemas";

export async function GET(req: Request) {
  const { error } = await requireStaffSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const lessonId = searchParams.get("lessonId");
  if (!lessonId) {
    return jsonError("VALIDATION_ERROR", "Thiếu lessonId.");
  }

  const repo = getRepository();
  const exercises = await repo.listExercisesByLesson(lessonId);
  return NextResponse.json({ exercises });
}

export async function POST(req: Request) {
  const { error } = await requireStaffSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = adminExerciseSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu câu hỏi không hợp lệ."
    );
  }

  const repo = getRepository();
  const exercise = await repo.createExercise(parsed.data);
  return NextResponse.json({ exercise }, { status: 201 });
}
