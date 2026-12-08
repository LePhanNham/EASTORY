import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";

const actionSchema = z.object({
  action: z.enum(["bookmark", "difficult", "add_flashcard"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ vocabId: string }> }
) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { vocabId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Hành động không hợp lệ.");
  }

  try {
    const repo = getRepository();
    const res = await repo.toggleVocabularyState(
      ctx.profile.id,
      vocabId,
      parsed.data.action
    );
    return NextResponse.json(res);
  } catch {
    return jsonError("NOT_FOUND", "Không tìm thấy từ vựng.", 404);
  }
}
