import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";

export async function GET(req: Request) {
  const { error } = await requireSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const lang = searchParams.get("language") === "zh" ? "zh" : "ja";
  const level = searchParams.get("level") ?? (lang === "ja" ? "JLPT-N5-ref" : "HSK1-ref");

  if (!isPostgresConfigured()) {
    return NextResponse.json({ items: [] });
  }

  const { rows } = await getPgPool().query(
    `select id, term, reading_primary, reading_secondary, meaning_vi, han_viet, example_native, example_reading, example_vi, level_tag
     from vocabulary
     where language_code = $1 and level_tag = $2
     order by case when example_native is not null then 0 else 1 end, random()
     limit 12`,
    [lang, level]
  );

  return NextResponse.json({ items: rows });
}
