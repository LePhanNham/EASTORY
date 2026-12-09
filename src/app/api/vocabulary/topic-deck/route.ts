import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { getRepository } from "@/lib/repositories";

const deckSchema = z.object({
  languageCode: z.enum(["ja", "zh"]),
  topicSlug: z.string().min(1),
  levelTag: z.string().optional(),
});

export async function POST(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = deckSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Thiếu languageCode hoặc topicSlug.");
  }

  const repo = getRepository();
  const pageData = await repo.getVocabularyPage(ctx.profile.id, {
    languageCode: parsed.data.languageCode,
    topicSlug: parsed.data.topicSlug,
    levelTag: parsed.data.levelTag,
    page: 1,
    limit: 10,
  });

  if (pageData.items.length === 0) {
    return jsonError("NOT_FOUND", "Không có từ vựng nào trong chủ đề này.", 404);
  }

  if (!isPostgresConfigured()) {
    let created = 0;
    for (const v of pageData.items) {
      await repo.toggleVocabularyState(ctx.profile.id, v.id, "add_flashcard");
      created++;
    }
    return NextResponse.json({ ok: true, addedCount: created });
  }

  const pool = getPgPool();
  let addedCount = 0;
  for (const v of pageData.items) {
    const cardId = `fc-${ctx.profile.id}-${v.id}`;
    const { rowCount } = await pool.query(
      `insert into flashcards (id, user_id, vocabulary_id, language_code, deck_type, deck_name, front_text, front_reading, back_meaning, example_text, source)
       values ($1, $2, $3, $4, 'topic', $5, $6, $7, $8, $9, 'vocabulary')
       on conflict (id) do nothing`,
      [
        cardId,
        ctx.profile.id,
        v.id,
        v.language_code,
        v.topic_label_vi ?? "Chủ đề",
        v.term,
        v.reading_primary,
        v.meaning_vi,
        v.example_native ?? null,
      ]
    );
    addedCount += rowCount ?? 0;
  }

  return NextResponse.json({
    ok: true,
    addedCount,
    topicLabel: pageData.items[0]?.topic_label_vi ?? parsed.data.topicSlug,
  });
}
