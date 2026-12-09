import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { awardRpgProgressAndSeal } from "@/lib/signature/passport-service";
import { computeLevelFromXp } from "@/lib/utils";
import type { LanguageCode } from "@/types/domain";

const completeSchema = z.object({
  chapterId: z.string().min(1),
  reputationDelta: z.number().int().min(0).max(50).optional(),
  toneDelta: z.number().int().min(0).max(50).optional(),
  culturalDelta: z.number().int().min(0).max(50).optional(),
  combo: z.number().int().min(0).max(50).optional(),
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

  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Thiếu chapterId.");
  }

  if (!isPostgresConfigured()) {
    return NextResponse.json({ ok: true, xpEarned: 0 });
  }

  const pool = getPgPool();
  const { rows: chapRows } = await pool.query(
    `select sc.xp_reward, s.language_code
     from story_chapters sc
     join stories s on s.id = sc.story_id
     where sc.id = $1`,
    [parsed.data.chapterId]
  );
  if (chapRows.length === 0) {
    return jsonError("NOT_FOUND", "Không tìm thấy chương truyện.", 404);
  }

  const { xp_reward: xpReward, language_code: lang } = chapRows[0];

  const { rows: existing } = await pool.query(
    `select completed from user_story_progress where user_id = $1 and chapter_id = $2`,
    [ctx.profile.id, parsed.data.chapterId]
  );
  const alreadyDone = Boolean(existing[0]?.completed);

  await pool.query(
    `insert into user_story_progress (user_id, chapter_id, completed)
     values ($1, $2, true)
     on conflict (user_id, chapter_id) do update set completed = true, updated_at = now()`,
    [ctx.profile.id, parsed.data.chapterId]
  );

  const earned = alreadyDone ? Math.round(Number(xpReward) * 0.3) : Number(xpReward);
  const { rows: statRows } = await pool.query(
    `select total_xp from user_statistics where user_id = $1 and language_code = $2`,
    [ctx.profile.id, lang]
  );
  const nextXp = Number(statRows[0]?.total_xp ?? 0) + earned;
  await pool.query(
    `update user_statistics set total_xp = $1, level = $2 where user_id = $3 and language_code = $4`,
    [nextXp, computeLevelFromXp(nextXp).level, ctx.profile.id, lang]
  );

  const newlyUnlockedSeal = await awardRpgProgressAndSeal({
    userId: ctx.profile.id,
    languageCode: lang as LanguageCode,
    reputationDelta: parsed.data.reputationDelta ?? 12,
    toneDelta: parsed.data.toneDelta ?? 10,
    culturalDelta: parsed.data.culturalDelta ?? 12,
    combo: parsed.data.combo ?? 1,
    unlockRefType: "story_chapter",
    unlockRefId: parsed.data.chapterId,
  });

  return NextResponse.json({
    ok: true,
    xpEarned: earned,
    newlyUnlockedSeal,
  });
}
