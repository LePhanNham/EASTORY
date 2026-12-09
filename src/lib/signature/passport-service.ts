import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import type { LanguageCode } from "@/types/domain";

export interface HankoSealItem {
  id: string;
  language_code: LanguageCode;
  kanji_seal: string;
  title_vi: string;
  district_name: string;
  subtitle_vi: string;
  lore_vi: string;
  unlock_condition_type: string;
  unlock_ref_id: string | null;
  ink_color: string;
  order_index: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface RpgProfileData {
  persona_title: string;
  reputation_score: number;
  tone_mastery: number;
  cultural_iq: number;
  best_combo: number;
}

export interface PassportPayload {
  languageCode: LanguageCode;
  rpg: RpgProfileData;
  seals: HankoSealItem[];
  unlockedCount: number;
  completedChaptersCount: number;
}

export function computePersonaTitle(
  languageCode: LanguageCode,
  reputation: number,
  unlockedCount: number
): string {
  if (languageCode === "zh") {
    if (reputation >= 80 || unlockedCount >= 5) return "Đối tác dự án Lục Gia Chủy";
    if (reputation >= 55 || unlockedCount >= 3) return "Điều phối viên Phố Đông";
    if (reputation >= 38 || unlockedCount >= 2) return "Lữ khách Phố cổ Thượng Hải";
    return "Tân binh Hồng Kiều";
  }
  if (reputation >= 85 || unlockedCount >= 6) return "Chuyên gia Thương thuyết N2";
  if (reputation >= 60 || unlockedCount >= 4) return "Thực tập sinh IT Yokohama";
  if (reputation >= 38 || unlockedCount >= 2) return "Du học sinh Phố Shinjuku";
  return "Lữ khách Sân bay Narita";
}

export async function ensureAndGetPassport(
  userId: string,
  languageCode: LanguageCode
): Promise<PassportPayload> {
  if (!isPostgresConfigured()) {
    return {
      languageCode,
      rpg: {
        persona_title: computePersonaTitle(languageCode, 30, 1),
        reputation_score: 30,
        tone_mastery: 35,
        cultural_iq: 25,
        best_combo: 1,
      },
      seals: [],
      unlockedCount: 0,
      completedChaptersCount: 0,
    };
  }

  const pool = getPgPool();

  // Ensure RPG profile exists
  await pool.query(
    `insert into user_rpg_profile (user_id, language_code, persona_title)
     values ($1, $2, $3)
     on conflict (user_id, language_code) do nothing`,
    [userId, languageCode, computePersonaTitle(languageCode, 25, 1)]
  );

  // Ensure starter Hanko seal unlocked
  await pool.query(
    `insert into user_hanko_seals (user_id, seal_id)
     select $1, id from hanko_seals
     where language_code = $2 and unlock_condition_type = 'starter'
     on conflict do nothing`,
    [userId, languageCode]
  );

  // Auto-evaluate lesson_count & completed story chapters for any earned seals
  const [{ rows: doneLessonRows }, { rows: doneStoryRows }] = await Promise.all([
    pool.query(
      `select count(*)::int as cnt
       from user_progress up
       join lessons l on l.id = up.lesson_id
       join units u on u.id = l.unit_id
       join courses c on c.id = u.course_id
       where up.user_id = $1 and c.language_code = $2 and up.status in ('completed', 'mastered')`,
      [userId, languageCode]
    ),
    pool.query(
      `select sc.id
       from user_story_progress usp
       join story_chapters sc on sc.id = usp.chapter_id
       join stories s on s.id = sc.story_id
       where usp.user_id = $1 and s.language_code = $2 and usp.completed = true`,
      [userId, languageCode]
    ),
  ]);

  const doneLessons = Number(doneLessonRows[0]?.cnt ?? 0);
  const doneChapterIds = doneStoryRows.map((r) => String(r.id));

  // Grant story_chapter & lesson_count seals that meet threshold
  const { rows: allSealRows } = await pool.query(
    `select * from hanko_seals where language_code = $1 order by order_index`,
    [languageCode]
  );

  for (const s of allSealRows) {
    const condType = String(s.unlock_condition_type);
    const refId = s.unlock_ref_id ? String(s.unlock_ref_id) : "";
    const shouldUnlock =
      (condType === "story_chapter" && doneChapterIds.includes(refId)) ||
      (condType === "lesson_count" && doneLessons >= Number(refId || "999"));
    if (shouldUnlock) {
      await pool.query(
        `insert into user_hanko_seals (user_id, seal_id) values ($1, $2) on conflict do nothing`,
        [userId, String(s.id)]
      );
    }
  }

  const [{ rows: rpgRows }, { rows: userSealRows }] = await Promise.all([
    pool.query(
      `select * from user_rpg_profile where user_id = $1 and language_code = $2`,
      [userId, languageCode]
    ),
    pool.query(
      `select seal_id, unlocked_at from user_hanko_seals where user_id = $1`,
      [userId]
    ),
  ]);

  const unlockedMap = new Map<string, string>();
  for (const r of userSealRows) {
    unlockedMap.set(String(r.seal_id), new Date(String(r.unlocked_at)).toISOString());
  }

  const seals: HankoSealItem[] = allSealRows.map((r) => ({
    id: String(r.id),
    language_code: r.language_code as LanguageCode,
    kanji_seal: String(r.kanji_seal),
    title_vi: String(r.title_vi),
    district_name: String(r.district_name),
    subtitle_vi: String(r.subtitle_vi),
    lore_vi: String(r.lore_vi),
    unlock_condition_type: String(r.unlock_condition_type),
    unlock_ref_id: r.unlock_ref_id ? String(r.unlock_ref_id) : null,
    ink_color: String(r.ink_color ?? "#D94F45"),
    order_index: Number(r.order_index ?? 0),
    unlocked: unlockedMap.has(String(r.id)),
    unlocked_at: unlockedMap.get(String(r.id)) ?? null,
  }));

  const unlockedCount = seals.filter((s) => s.unlocked).length;
  const rpgRow = rpgRows[0];
  const rep = Number(rpgRow?.reputation_score ?? 25);
  const persona = computePersonaTitle(languageCode, rep, unlockedCount);

  if (rpgRow && rpgRow.persona_title !== persona) {
    await pool.query(
      `update user_rpg_profile set persona_title = $1, updated_at = now() where user_id = $2 and language_code = $3`,
      [persona, userId, languageCode]
    );
  }

  return {
    languageCode,
    rpg: {
      persona_title: persona,
      reputation_score: Math.min(100, rep),
      tone_mastery: Math.min(100, Number(rpgRow?.tone_mastery ?? 30)),
      cultural_iq: Math.min(100, Number(rpgRow?.cultural_iq ?? 25)),
      best_combo: Number(rpgRow?.best_combo ?? 0),
    },
    seals,
    unlockedCount,
    completedChaptersCount: doneChapterIds.length,
  };
}

export async function awardRpgProgressAndSeal(input: {
  userId: string;
  languageCode: LanguageCode;
  reputationDelta?: number;
  toneDelta?: number;
  culturalDelta?: number;
  combo?: number;
  unlockRefType?: "story_chapter" | "course";
  unlockRefId?: string;
}): Promise<HankoSealItem | null> {
  if (!isPostgresConfigured()) return null;
  const pool = getPgPool();

  let targetSealRow: Record<string, unknown> | null = null;
  let alreadyOwned = false;
  if (input.unlockRefType && input.unlockRefId) {
    const { rows: sealRows } = await pool.query(
      `select * from hanko_seals
       where language_code = $1 and unlock_condition_type = $2 and unlock_ref_id = $3
       limit 1`,
      [input.languageCode, input.unlockRefType, input.unlockRefId]
    );
    if (sealRows.length > 0) {
      const sealRow = sealRows[0];
      targetSealRow = sealRow;
      const { rows: ownedRows } = await pool.query(
        `select 1 from user_hanko_seals where user_id = $1 and seal_id = $2`,
        [input.userId, String(sealRow.id)]
      );
      alreadyOwned = ownedRows.length > 0;
    }
  }

  await ensureAndGetPassport(input.userId, input.languageCode);

  const repDelta = Math.max(0, Math.round(input.reputationDelta ?? 0));
  const toneDelta = Math.max(0, Math.round(input.toneDelta ?? 0));
  const cultDelta = Math.max(0, Math.round(input.culturalDelta ?? 0));
  const combo = Math.max(0, Math.round(input.combo ?? 0));

  await pool.query(
    `update user_rpg_profile
     set reputation_score = least(100, reputation_score + $1),
         tone_mastery = least(100, tone_mastery + $2),
         cultural_iq = least(100, cultural_iq + $3),
         best_combo = greatest(best_combo, $4),
         updated_at = now()
     where user_id = $5 and language_code = $6`,
    [repDelta, toneDelta, cultDelta, combo, input.userId, input.languageCode]
  );

  if (targetSealRow && !alreadyOwned) {
    await pool.query(
      `insert into user_hanko_seals (user_id, seal_id)
       values ($1, $2)
       on conflict (user_id, seal_id) do nothing`,
      [input.userId, String(targetSealRow.id)]
    );
    return {
      id: String(targetSealRow.id),
      language_code: targetSealRow.language_code as LanguageCode,
      kanji_seal: String(targetSealRow.kanji_seal),
      title_vi: String(targetSealRow.title_vi),
      district_name: String(targetSealRow.district_name),
      subtitle_vi: String(targetSealRow.subtitle_vi),
      lore_vi: String(targetSealRow.lore_vi),
      unlock_condition_type: String(targetSealRow.unlock_condition_type),
      unlock_ref_id: targetSealRow.unlock_ref_id
        ? String(targetSealRow.unlock_ref_id)
        : null,
      ink_color: String(targetSealRow.ink_color ?? "#D94F45"),
      order_index: Number(targetSealRow.order_index ?? 0),
      unlocked: true,
      unlocked_at: new Date().toISOString(),
    };
  }

  return null;
}
