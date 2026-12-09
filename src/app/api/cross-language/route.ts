import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";

export async function GET(req: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter") ?? "all";
  const query = searchParams.get("query")?.trim() ?? "";

  if (!isPostgresConfigured()) {
    return NextResponse.json({ items: [] });
  }

  const conds: string[] = [];
  const params: unknown[] = [];
  if (filter === "false_friends") {
    conds.push(`is_false_friend = true`);
  } else if (filter === "cognates") {
    conds.push(`is_false_friend = false`);
  }
  if (query) {
    params.push(`%${query}%`);
    const p = `$${params.length}`;
    conds.push(
      `(glyph ilike ${p} or zh_simplified ilike ${p} or ja_word ilike ${p} or han_viet ilike ${p} or zh_meaning_vi ilike ${p} or ja_meaning_vi ilike ${p})`
    );
  }

  const whereSql = conds.length > 0 ? `where ${conds.join(" and ")}` : "";
  const { rows } = await getPgPool().query(
    `select * from cross_language_items ${whereSql} order by is_false_friend desc, id asc`,
    params
  );

  return NextResponse.json({ items: rows });
}
