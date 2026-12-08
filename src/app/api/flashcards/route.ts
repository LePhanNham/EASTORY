import { NextResponse } from "next/server";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import {
  createFlashcardSchema,
  importFlashcardsSchema,
} from "@/lib/validation/schemas";
import type { LanguageCode } from "@/types/domain";

export async function GET(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const langParam = searchParams.get("language");
  const languageCode: LanguageCode =
    langParam === "zh" || langParam === "ja"
      ? langParam
      : ctx.profile.active_language_code;

  const dueOnly = searchParams.get("dueOnly") === "true";
  const deckType = searchParams.get("deckType") ?? undefined;
  const query = searchParams.get("query") ?? undefined;

  const repo = getRepository();
  const payload = await repo.getFlashcards(ctx.profile.id, {
    languageCode,
    dueOnly,
    deckType,
    query,
  });

  return NextResponse.json({ languageCode, ...payload });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  // Batch import or single card creation
  if (
    typeof body === "object" &&
    body !== null &&
    "items" in body
  ) {
    const parsedImport = importFlashcardsSchema.safeParse(body);
    if (!parsedImport.success) {
      return jsonError(
        "VALIDATION_ERROR",
        parsedImport.error.issues[0]?.message ?? "Dữ liệu import không hợp lệ."
      );
    }
    const repo = getRepository();
    const created = await repo.importFlashcards(
      ctx.profile.id,
      parsedImport.data
    );
    return NextResponse.json({ importedCount: created.length, cards: created }, { status: 201 });
  }

  const parsed = createFlashcardSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu thẻ không hợp lệ."
    );
  }

  const repo = getRepository();
  const card = await repo.createFlashcard(ctx.profile.id, parsed.data);
  return NextResponse.json({ card }, { status: 201 });
}
