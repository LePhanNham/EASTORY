import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { reviewFlashcardSchema } from "@/lib/validation/schemas";

export async function POST(
  req: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { cardId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = reviewFlashcardSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Đánh giá FSRS phải từ 1 đến 4.");
  }

  const repo = getRepository();
  const result = await repo.reviewFlashcard(
    ctx.profile.id,
    cardId,
    parsed.data.rating
  );
  if (!result) {
    return jsonError("NOT_FOUND", "Không tìm thấy thẻ Flashcard.", 404);
  }

  return NextResponse.json(result);
}
