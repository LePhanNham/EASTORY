import { NextResponse } from "next/server";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminUnitSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const { error } = await requireStaffSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = adminUnitSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu Unit không hợp lệ."
    );
  }

  const repo = getRepository();
  const unit = await repo.createUnit(parsed.data);
  return NextResponse.json({ unit }, { status: 201 });
}
