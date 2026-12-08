import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";

export async function POST(
  _req: Request,
  context: { params: Promise<{ cardId: string }> }
) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { cardId } = await context.params;
  const repo = getRepository();
  const card = await repo.toggleFlashcardDifficult(ctx.profile.id, cardId);
  if (!card) {
    return jsonError("NOT_FOUND", "Không tìm thấy thẻ Flashcard.", 404);
  }

  return NextResponse.json({ card });
}
