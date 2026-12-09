import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { computeLevelFromXp } from "@/lib/utils";

const gameCompleteSchema = z.object({
  languageCode: z.enum(["ja", "zh"]),
  gameSlug: z.enum([
    "character_match",
    "word_drop",
    "listening_rush",
    "kanji_detective",
  ]),
  score: z.number().int().min(0).max(10000),
  accuracy: z.number().int().min(0).max(100),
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

  const parsed = gameCompleteSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Dữ liệu kết quả mini game không hợp lệ.");
  }

  const xpEarned = Math.max(
    5,
    Math.min(60, Math.round(parsed.data.score / 20) + Math.round(parsed.data.accuracy / 10))
  );

  if (!isPostgresConfigured()) {
    return NextResponse.json({ ok: true, xpEarned });
  }

  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `insert into game_sessions (id, user_id, language_code, game_slug, score, accuracy, xp_earned)
       values ($1, $2, $3, $4, $5, $6, $7)`,
      [
        `gs-${crypto.randomUUID()}`,
        ctx.profile.id,
        parsed.data.languageCode,
        parsed.data.gameSlug,
        parsed.data.score,
        parsed.data.accuracy,
        xpEarned,
      ]
    );

    const { rows: statRows } = await client.query(
      `select total_xp from user_statistics where user_id = $1 and language_code = $2`,
      [ctx.profile.id, parsed.data.languageCode]
    );
    const nextXp = Number(statRows[0]?.total_xp ?? 0) + xpEarned;
    await client.query(
      `update user_statistics set total_xp = $1, level = $2 where user_id = $3 and language_code = $4`,
      [
        nextXp,
        computeLevelFromXp(nextXp).level,
        ctx.profile.id,
        parsed.data.languageCode,
      ]
    );

    await client.query(
      `insert into analytics_events (id, user_id, language_code, event_name, properties)
       values ($1, $2, $3, 'minigame_completed', $4)`,
      [
        crypto.randomUUID(),
        ctx.profile.id,
        parsed.data.languageCode,
        JSON.stringify({
          gameSlug: parsed.data.gameSlug,
          score: parsed.data.score,
          accuracy: parsed.data.accuracy,
          xpEarned,
        }),
      ]
    );

    await client.query("COMMIT");
    return NextResponse.json({ ok: true, xpEarned, totalXp: nextXp });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
