import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import { getStaticCatalog } from "@/lib/seed/catalog-loader";
import { computeLevelFromXp } from "@/lib/utils";

interface BankQuestion {
  id: string;
  level_tag: string;
  paper_id?: string;
  paper_label?: string;
  mondai_order?: number;
  skill: string;
  prompt: string;
  nativeText: string;
  reading?: string | null;
  options: Array<{ id: string; label: string; isCorrect: boolean }>;
  explanation: string;
  tag: string;
}

let cachedJlptBank: BankQuestion[] | null = null;

function loadJlptExamBank(): BankQuestion[] {
  if (cachedJlptBank) return cachedJlptBank;
  const p = path.join(process.cwd(), "src/data/jlpt-exam-bank.json");
  if (!fs.existsSync(p)) {
    cachedJlptBank = [];
    return cachedJlptBank;
  }
  cachedJlptBank = JSON.parse(fs.readFileSync(p, "utf8")) as BankQuestion[];
  return cachedJlptBank;
}

function buildStructuredExamPayload(level: string, paperParam: string | null) {
  const bank = loadJlptExamBank().filter((q) => q.level_tag === level);
  if (bank.length === 0) return { papers: [], activePaper: null, questions: [] };

  const paperMap = new Map<string, { id: string; title: string; questionCount: number }>();
  for (const q of bank) {
    const pid = q.paper_id || "paper-1";
    const existing = paperMap.get(pid);
    if (existing) {
      existing.questionCount += 1;
    } else {
      paperMap.set(pid, {
        id: pid,
        title: q.paper_label || `Đề chuẩn ${level} — ${pid}`,
        questionCount: 1,
      });
    }
  }
  const papers = Array.from(paperMap.values()).sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true })
  );

  const activePaper =
    paperParam === "random"
      ? "random"
      : papers.find((p) => p.id === paperParam)?.id ?? papers[0]?.id ?? null;

  const selected =
    activePaper === "random"
      ? [...bank].sort(() => Math.random() - 0.5).slice(0, 20)
      : bank
          .filter((q) => (q.paper_id || "paper-1") === activePaper)
          .sort((a, b) => (a.mondai_order ?? 9) - (b.mondai_order ?? 9))
          .slice(0, 35);

  return {
    papers,
    activePaper,
    questions: selected.map((q) => ({
      id: q.id,
      skill: (q.skill === "vocabulary" ? "vocabulary" : "grammar") as "vocabulary" | "grammar",
      prompt: q.paper_label ? `[${q.paper_label}] ${q.prompt}` : q.prompt,
      nativeText: q.nativeText,
      reading: q.reading ?? null,
      options: q.options,
      explanation: q.explanation,
      tag: q.tag,
    })),
  };
}

export async function GET(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const lang = searchParams.get("language") === "zh" ? "zh" : "ja";
  const level = searchParams.get("level") ?? (lang === "ja" ? "JLPT-N5-ref" : "HSK1-ref");
  const paperParam = searchParams.get("paper");

  if (!isPostgresConfigured()) {
    if (lang === "ja") {
      const payload = buildStructuredExamPayload(level, paperParam);
      if (payload.questions.length > 0) {
        return NextResponse.json({ ...payload, history: [] });
      }
    }
    const catalog = getStaticCatalog();
    const shuffle = <T,>(arr: T[]): T[] => [...arr].sort(() => Math.random() - 0.5);

    const vocabRows = shuffle(
      catalog.vocabulary.filter(
        (v) =>
          v.language_code === lang &&
          v.level_tag === level &&
          Boolean(v.meaning_vi?.trim())
      )
    ).slice(0, 40);

    const grammarRows = shuffle(
      catalog.grammar.filter(
        (g) => g.language_code === lang && g.level_tag === level
      )
    ).slice(0, 25);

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

    for (let i = 0; i < Math.min(9, vocabRows.length); i++) {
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

    for (let i = 0; i < Math.min(6, grammarRows.length); i++) {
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
        prompt: "Mẫu ngữ pháp dưới đây diễn đạt ý nghĩa nào?",
        nativeText: String(target.pattern),
        reading: target.reading ? String(target.reading) : null,
        options: opts,
        explanation: `${target.pattern}${target.formation ? ` (${target.formation})` : ""}: ${target.title_vi}`,
        tag: `${level}:grammar`,
      });
    }

    return NextResponse.json({ questions, history: [] });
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

  if (lang === "ja") {
    const payload = buildStructuredExamPayload(level, paperParam);
    if (payload.questions.length > 0) {
      return NextResponse.json({
        ...payload,
        history: historyRows,
      });
    }
  }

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
