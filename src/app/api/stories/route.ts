import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
import type { LanguageCode } from "@/types/domain";

interface RawJaStoryFile {
  stories?: Array<{
    id: string;
    language_code: "ja";
    level: string;
    level_tag: string;
    title_ja: string;
    title_vi: string;
    summary_vi: string;
    source_name?: string;
    lines: Array<{
      speaker: string;
      native: string;
      reading?: string;
      vi: string;
    }>;
  }>;
}

function loadFallbackStories(languageCode: LanguageCode) {
  if (languageCode === "ja") {
    const jaPath = path.join(process.cwd(), "src/data/ja-stories-full.json");
    if (!fs.existsSync(jaPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(jaPath, "utf8")) as RawJaStoryFile;
    const rawStories = parsed.stories ?? [];
    if (rawStories.length === 0) return [];

    // Group stories by JLPT level (N5, N4, N3, N2, N1)
    const levels = ["N5", "N4", "N3", "N2", "N1"];
    return levels
      .map((lvl) => {
        const items = rawStories.filter((s) => s.level === lvl);
        if (items.length === 0) return null;
        return {
          id: `story-ja-${lvl.toLowerCase()}`,
          language_code: "ja" as const,
          title: `Đọc hiểu & Tình huống Nhật Bản — ${lvl}`,
          synopsis: `Tuyển tập ${items.length} bài đọc thực tế trình độ ${lvl} (kèm phiên âm, dịch nghĩa tiếng Việt & phát âm).`,
          chapters: items.map((item, idx) => {
            const nodes = item.lines.map((line, nIdx) => {
              const nodeId = `${item.id}-node-${nIdx + 1}`;
              const isEnding = nIdx === item.lines.length - 1;
              return {
                id: nodeId,
                speaker_name: line.speaker || "Người kể chuyện",
                speaker_role: item.source_name || "Đọc hiểu thực tế",
                text_native: line.native,
                text_reading: line.reading || null,
                text_vi: line.vi,
                is_ending: isEnding,
                next_node_id: isEnding ? null : `${item.id}-node-${nIdx + 2}`,
                choices: [],
              };
            });
            return {
              id: item.id,
              chapter_number: idx + 1,
              title: `${item.title_ja} — ${item.title_vi}`,
              setting_location: `Nhật Bản (${lvl})`,
              mission_objective: item.summary_vi,
              xp_reward: 35,
              completed: false,
              nodes,
            };
          }),
        };
      })
      .filter(Boolean);
  }

  return [];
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

  if (!isPostgresConfigured()) {
    return NextResponse.json({
      languageCode,
      stories: loadFallbackStories(languageCode),
    });
  }

  const pool = getPgPool();
  const [{ rows: stories }, { rows: chapters }, { rows: nodes }, { rows: choices }, { rows: progress }] =
    await Promise.all([
      pool.query(`select * from stories where language_code = $1`, [
        languageCode,
      ]),
      pool.query(`select * from story_chapters order by chapter_number`),
      pool.query(`select * from dialogue_nodes order by order_index`),
      pool.query(`select * from dialogue_choices`),
      pool.query(`select * from user_story_progress where user_id = $1`, [
        ctx.profile.id,
      ]),
    ]);

  const progMap = new Map(
    progress.map((p) => [String(p.chapter_id), Boolean(p.completed)])
  );

  const hydrated = stories.map((s) => ({
    ...s,
    chapters: chapters
      .filter((c) => c.story_id === s.id)
      .map((c) => ({
        ...c,
        completed: progMap.get(String(c.id)) ?? false,
        nodes: nodes
          .filter((n) => n.chapter_id === c.id)
          .map((n) => ({
            ...n,
            choices: choices.filter((ch) => ch.node_id === n.id),
          })),
      })),
  }));

  const extraStories =
    languageCode === "ja" ? loadFallbackStories("ja") : [];

  return NextResponse.json({
    languageCode,
    stories: [...hydrated, ...extraStories],
  });
}
