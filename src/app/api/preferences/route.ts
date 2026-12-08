import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { preferencesUpdateSchema } from "@/lib/validation/schemas";

export async function PATCH(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = preferencesUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Tùy chọn không hợp lệ."
    );
  }

  const repo = getRepository();
  const updated = await repo.updatePreferences(ctx.profile.id, parsed.data);
  return NextResponse.json(updated);
}
