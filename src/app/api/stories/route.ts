import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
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

  if (!isPostgresConfigured()) {
    return NextResponse.json({ languageCode, stories: [] });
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

  return NextResponse.json({ languageCode, stories: hydrated });
}
