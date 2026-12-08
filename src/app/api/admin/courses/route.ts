import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminCourseSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { error } = await requireStaffSession();
  if (error) return error;

  const repo = getRepository();
  const courses = await repo.listAdminCourses();
  return NextResponse.json({ courses });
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

  const parsed = adminCourseSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu khóa học không hợp lệ."
    );
  }

  const repo = getRepository();
  const course = await repo.createCourse(parsed.data);
  return NextResponse.json({ course }, { status: 201 });
}
