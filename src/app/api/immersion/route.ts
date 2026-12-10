import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import type { LanguageCode } from "@/types/domain";

export interface CulturalSituationItem {
  id: string;
  language_code: LanguageCode;
  seq_number: number;
  title_vi: string;
  topic_category: string;
  level_tag: string;
  setting_vi: string;
  key_phrase: string;
  key_reading: string;
  key_meaning_vi: string;
  grammar_note_vi: string;
  tip_vi: string;
  vocab_focus: Array<{ term: string; reading: string; meaning_vi: string }>;
  source_name: string;
  source_url: string;
}

export interface WritingRadicalItem {
  glyph: string;
  name_vi: string;
  origin_vi: string;
  stroke_order_rule_vi: string;
  examples_ja: string[];
  examples_zh: string[];
  source_url: string;
  order_index: number;
}

function readFallbackData(languageCode: LanguageCode): {
  situations: CulturalSituationItem[];
  radicals: WritingRadicalItem[];
} {
  const situations: CulturalSituationItem[] = [];
  const radicals: WritingRadicalItem[] = [];

  if (languageCode === "ja") {
    const nhkPath = path.join(process.cwd(), "src/data/nhk-vi-lessons.json");
    if (fs.existsSync(nhkPath)) {
      const items = JSON.parse(fs.readFileSync(nhkPath, "utf8")) as Array<{
        lesson_number: number;
        title_vi: string;
        source_url: string;
        setting_vi: string;
        topic_category: string;
        key_phrase_ja: string;
        key_phrase_romaji_or_kana: string;
        key_phrase_vi: string;
        grammar_point: string;
        cultural_tip_vi: string;
        vocab_focus: Array<{ ja: string; reading: string; meaning_vi: string }>;
      }>;
      for (const item of items) {
        situations.push({
          id: `nhk-ja-${String(item.lesson_number).padStart(2, "0")}`,
          language_code: "ja",
          seq_number: item.lesson_number,
          title_vi: item.title_vi.replace(/\.$/, ""),
          topic_category: item.topic_category,
          level_tag: "Sơ cấp (NHK)",
          setting_vi: item.setting_vi,
          key_phrase: item.key_phrase_ja,
          key_reading: item.key_phrase_romaji_or_kana,
          key_meaning_vi: item.key_phrase_vi,
          grammar_note_vi: item.grammar_point,
          tip_vi: item.cultural_tip_vi,
          vocab_focus: item.vocab_focus.map((v) => ({
            term: v.ja,
            reading: v.reading,
            meaning_vi: v.meaning_vi,
          })),
          source_name: "NHK World Tiếng Việt",
          source_url: item.source_url,
        });
      }
    }
  }

  const zhPath = path.join(process.cwd(), "src/data/grok-zh-radicals.json");
  if (fs.existsSync(zhPath)) {
    const raw = JSON.parse(fs.readFileSync(zhPath, "utf8")) as {
      zh_situations: Array<{
        id: string;
        source_url: string;
        level_tag: string;
        title_vi: string;
        topic_category: string;
        key_sentence_zh: string;
        pinyin: string;
        meaning_vi: string;
        grammar_note_vi: string;
        tone_tip_vi: string;
        vocab_focus: Array<{ zh: string; pinyin: string; meaning_vi: string }>;
      }>;
      writing_radicals: WritingRadicalItem[];
    };

    const zhTopicLabel: Record<string, string> = {
      greetings_introductions: "Giao tiếp",
      ordering_food: "Ẩm thực",
      shopping_prices: "Mua sắm",
      shopping_bargaining: "Mua sắm",
      time_and_schedule: "Thời gian",
      asking_directions: "Di chuyển",
      taxi_transport: "Di chuyển",
      metro_transfer: "Di chuyển",
      high_speed_rail: "Di chuyển",
      payment: "Mua sắm",
      cafe_choices: "Ẩm thực",
      health_advice: "Sức khỏe",
      hospital: "Sức khỏe",
      renting: "Đời sống",
      bank: "Mua sắm",
      job_interview: "Công việc",
      office: "Công việc",
      procedures: "Đời sống",
      making_plans: "Kế hoạch",
      planning: "Kế hoạch",
    };

    if (languageCode === "zh") {
      raw.zh_situations.forEach((s, idx) => {
        situations.push({
          id: s.id,
          language_code: "zh",
          seq_number: idx + 1,
          title_vi: s.title_vi,
          topic_category: zhTopicLabel[s.topic_category] ?? "Giao tiếp",
          level_tag: s.level_tag,
          setting_vi: `Ngữ cảnh ${s.level_tag} thực tế`,
          key_phrase: s.key_sentence_zh,
          key_reading: s.pinyin,
          key_meaning_vi: s.meaning_vi,
          grammar_note_vi: s.grammar_note_vi,
          tip_vi: s.tone_tip_vi,
          vocab_focus: s.vocab_focus.map((v) => ({
            term: v.zh,
            reading: v.pinyin,
            meaning_vi: v.meaning_vi,
          })),
          source_name: "AllSet Learning",
          source_url: s.source_url,
        });
      });
    }
    raw.writing_radicals.forEach((r, idx) => {
      radicals.push({ ...r, order_index: idx + 1 });
    });
  }

  return { situations, radicals };
}

export async function GET(req: Request) {
  const { ctx, error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const langParam = searchParams.get("language");
  const languageCode: LanguageCode =
    langParam === "zh" || langParam === "ja"
      ? langParam
      : ctx.profile.active_language_code;

  let situations: CulturalSituationItem[] = [];
  let radicals: WritingRadicalItem[] = [];

  if (isPostgresConfigured()) {
    const pool = getPgPool();
    const [{ rows: sitRows }, { rows: radRows }] = await Promise.all([
      pool.query(
        `select * from cultural_situations where language_code = $1 order by seq_number`,
        [languageCode]
      ),
      pool.query(`select * from writing_radicals order by order_index`),
    ]);
    situations = sitRows.map((r) => ({
      id: String(r.id),
      language_code: r.language_code as LanguageCode,
      seq_number: Number(r.seq_number),
      title_vi: String(r.title_vi),
      topic_category: String(r.topic_category),
      level_tag: String(r.level_tag),
      setting_vi: String(r.setting_vi),
      key_phrase: String(r.key_phrase),
      key_reading: String(r.key_reading),
      key_meaning_vi: String(r.key_meaning_vi),
      grammar_note_vi: String(r.grammar_note_vi),
      tip_vi: String(r.tip_vi),
      vocab_focus: (r.vocab_focus as CulturalSituationItem["vocab_focus"]) ?? [],
      source_name: String(r.source_name),
      source_url: String(r.source_url),
    }));
    radicals = radRows.map((r) => ({
      glyph: String(r.glyph),
      name_vi: String(r.name_vi),
      origin_vi: String(r.origin_vi),
      stroke_order_rule_vi: String(r.stroke_order_rule_vi),
      examples_ja: (r.examples_ja as string[]) ?? [],
      examples_zh: (r.examples_zh as string[]) ?? [],
      source_url: String(r.source_url),
      order_index: Number(r.order_index ?? 0),
    }));
  } else {
    const fallback = readFallbackData(languageCode);
    situations = fallback.situations;
    radicals = fallback.radicals;
  }

  const topicMap = new Map<string, number>();
  for (const s of situations) {
    topicMap.set(s.topic_category, (topicMap.get(s.topic_category) ?? 0) + 1);
  }
  const topicBreakdown = Array.from(topicMap.entries()).map(([topic, count]) => ({
    topic,
    count,
  }));

  return NextResponse.json({
    languageCode,
    situations,
    topicBreakdown,
    radicals,
  });
}
