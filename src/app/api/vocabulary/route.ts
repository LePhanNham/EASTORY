import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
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

  const query = searchParams.get("query") ?? undefined;
  const levelTag = searchParams.get("level") ?? undefined;
  const topicSlug = searchParams.get("topic") ?? undefined;
  const bookmarkedOnly = searchParams.get("bookmarked") === "true";
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const limit = Number(searchParams.get("limit") ?? "24") || 24;

  const repo = getRepository();
  const payload = await repo.getVocabularyPage(ctx.profile.id, {
    languageCode,
    query,
    levelTag,
    topicSlug,
    bookmarkedOnly,
    page,
    limit,
  });

  return NextResponse.json({ languageCode, ...payload });
}
