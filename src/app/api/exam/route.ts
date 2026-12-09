import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { computeLevelFromXp } from "@/lib/utils";

export async function GET(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const lang = searchParams.get("language") === "zh" ? "zh" : "ja";
  const level = searchParams.get("level") ?? (lang === "ja" ? "JLPT-N5-ref" : "HSK1-ref");

  if (!isPostgresConfigured()) {
    return NextResponse.json({ questions: [], history: [] });
  }

  const pool = getPgPool();
  const [{ rows: vocabRows }, { rows: grammarRows }, { rows: historyRows }] =
    await Promise.all([
      pool.query(
        `select id, term, reading_primary, reading_secondary, meaning_vi, han_viet, level_tag
         from vocabulary
         where language_code = $1 and level_tag = $2 and meaning_vi <> ''
         order by random()
         limit 40`,
        [lang, level]
      ),
      pool.query(
        `select id, pattern, reading, title_vi, formation, level_tag
         from grammar_points
         where language_code = $1 and level_tag = $2
         order by random()
         limit 20`,
        [lang, level]
      ),
      pool.query(
        `select * from exam_attempts where user_id = $1 and language_code = $2 order by completed_at desc limit 10`,
        [ctx.profile.id, lang]
      ),
    ]);

  // Construct up to 10 structured mock questions (Vocab + Grammar)
  const questions: Array<{
    id: string;
    skill: "vocabulary" | "grammar";
    prompt: string;
    nativeText: string;
    reading?: string | null;
    options: Array<{ id: string; label: string; isCorrect: boolean }>;
    explanation: string;
    tag: string;
  }> = [];

  for (let i = 0; i < Math.min(6, vocabRows.length); i++) {
    const target = vocabRows[i];
    const distractors = vocabRows
      .filter((v) => v.id !== target.id && v.meaning_vi !== target.meaning_vi)
      .slice(0, 3);
    if (distractors.length < 3) continue;

    const opts = [
      { id: `${target.id}-ok`, label: String(target.meaning_vi), isCorrect: true },
      ...distractors.map((d, idx) => ({
        id: `${target.id}-d${idx}`,
        label: String(d.meaning_vi),
        isCorrect: false,
      })),
    ].sort((a, b) => a.label.localeCompare(b.label));

    questions.push({
      id: `exam-v-${target.id}`,
      skill: "vocabulary",
      prompt: `Chọn nghĩa đúng cho từ ${level}:`,
      nativeText: String(target.term),
      reading: target.reading_primary ? String(target.reading_primary) : null,
      options: opts,
      explanation: `${target.term} (${target.reading_primary}) nghĩa là "${target.meaning_vi}"${target.han_viet ? ` · Hán Việt: ${target.han_viet}` : ""}.`,
      tag: `${level}:vocab`,
    });
  }

  for (let i = 0; i < Math.min(4, grammarRows.length); i++) {
    const target = grammarRows[i];
    const distractors = grammarRows
      .filter((g) => g.id !== target.id && g.title_vi !== target.title_vi)
      .slice(0, 3);
    if (distractors.length < 3) continue;

    const opts = [
      { id: `${target.id}-ok`, label: String(target.title_vi), isCorrect: true },
      ...distractors.map((d, idx) => ({
        id: `${target.id}-d${idx}`,
        label: String(d.title_vi),
        isCorrect: false,
      })),
    ].sort((a, b) => a.label.localeCompare(b.label));

    questions.push({
      id: `exam-g-${target.id}`,
      skill: "grammar",
      prompt: `Mẫu ngữ pháp dưới đây diễn đạt ý nghĩa nào?`,
      nativeText: String(target.pattern),
      reading: target.reading ? String(target.reading) : null,
      options: opts,
      explanation: `${target.pattern}${target.formation ? ` (${target.formation})` : ""}: ${target.title_vi}`,
      tag: `${level}:grammar`,
    });
  }

  return NextResponse.json({
    questions,
    history: historyRows,
  });
}

const submitExamSchema = z.object({
  languageCode: z.enum(["ja", "zh"]),
  levelTag: z.string().min(1),
  mode: z.enum(["practice", "timed_mock"]),
  score: z.number().int().min(0).max(100),
  totalQuestions: z.number().int().min(1).max(100),
  accuracy: z.number().int().min(0).max(100),
  durationSeconds: z.number().int().min(1).max(7200),
  weakTags: z.array(z.string()).default([]),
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

  const parsed = submitExamSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Dữ liệu nộp bài thi không hợp lệ.");
  }

  const xpEarned = Math.max(15, Math.round(parsed.data.accuracy * 0.6));

  if (!isPostgresConfigured()) {
    return NextResponse.json({ ok: true, xpEarned });
  }

  const pool = getPgPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      `insert into exam_attempts (id, user_id, language_code, level_tag, mode, score, total_questions, accuracy, duration_seconds, weak_tags)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        `exm-${crypto.randomUUID()}`,
        ctx.profile.id,
        parsed.data.languageCode,
        parsed.data.levelTag,
        parsed.data.mode,
        parsed.data.score,
        parsed.data.totalQuestions,
        parsed.data.accuracy,
        parsed.data.durationSeconds,
        JSON.stringify(parsed.data.weakTags),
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
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, xpEarned, totalXp: nextXp });
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
