import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";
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
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const limit = Number(searchParams.get("limit") ?? "24") || 24;

  const repo = getRepository();
  const data = await repo.getGrammarAndKanji({
    languageCode,
    levelTag,
    query,
    page,
    limit,
  });

  let clusters: unknown[] = [];
  if (languageCode === "ja" && isPostgresConfigured()) {
    const conds: string[] = [];
    const params: unknown[] = [];
    if (levelTag && levelTag !== "all") {
      params.push(levelTag);
      conds.push(`level_tag = $${params.length}`);
    }
    if (query?.trim()) {
      params.push(`%${query.trim()}%`);
      const p = `$${params.length}`;
      conds.push(
        `(pattern ilike ${p} or meaning_vi ilike ${p} or nuance_diff_vi ilike ${p})`
      );
    }
    const whereSql = conds.length > 0 ? `where ${conds.join(" and ")}` : "";
    const { rows } = await getPgPool().query(
      `select * from grammar_clusters ${whereSql} order by id asc`,
      params
    );
    clusters = rows;
  }

  return NextResponse.json({ languageCode, ...data, clusters });
}
