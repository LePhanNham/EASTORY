import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/helpers";
import { getPgPool } from "@/lib/db/pool";
import { isPostgresConfigured } from "@/lib/env";

function extractSvgPaths(svg: string): { paths: string[]; viewBox: string } {
  const vbMatch = svg.match(/viewBox="([^"]+)"/);
  const viewBox = vbMatch?.[1] ?? "0 0 109 109";
  const pathRegex = /<path[^>]*\sd="([^"]+)"/g;
  const paths: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = pathRegex.exec(svg)) !== null) {
    if (m[1]) paths.push(m[1]);
  }
  return { paths, viewBox };
}

export async function GET(
  req: Request,
  context: { params: Promise<{ char: string }> }
) {
  const { char } = await context.params;
  const decoded = decodeURIComponent(char).trim();
  const firstChar = Array.from(decoded)[0];
  if (!firstChar) {
    return jsonError("INVALID_CHAR", "Thiếu ký tự cần tra nét viết.");
  }

  const { searchParams } = new URL(req.url);
  const lang = searchParams.get("lang") === "zh" ? "zh" : "ja";

  if (isPostgresConfigured()) {
    try {
      const { rows } = await getPgPool().query(
        `select * from character_strokes where glyph = $1 and language_code = $2`,
        [firstChar, lang]
      );
      if (rows[0]) {
        return NextResponse.json({
          glyph: firstChar,
          languageCode: lang,
          strokeCount: Number(rows[0].stroke_count),
          paths: rows[0].paths as string[],
          medians: rows[0].medians as number[][][],
          viewBox: String(rows[0].view_box),
          source: String(rows[0].source),
        });
      }
    } catch {
      // Fall through to remote fetch
    }
  }

  let paths: string[] = [];
  let medians: number[][][] = [];
  let viewBox = "0 0 109 109";
  let source = "kanjivg";

  if (lang === "ja") {
    const codeHex = firstChar.codePointAt(0)?.toString(16).padStart(5, "0");
    if (codeHex) {
      try {
        const res = await fetch(
          `https://raw.githubusercontent.com/meiiie/hoc-tieng-nhat/main/data/strokes/${codeHex}.svg`
        );
        if (res.ok) {
          const svg = await res.text();
          const parsed = extractSvgPaths(svg);
          paths = parsed.paths;
          viewBox = parsed.viewBox;
        }
      } catch {
        // Ignore network errors
      }
    }
  }

  if (paths.length === 0) {
    // Fallback / Chinese MakeMeAHanzi via hanzi-writer-data
    try {
      const res = await fetch(
        `https://cdn.jsdelivr.net/npm/hanzi-writer-data@latest/${encodeURIComponent(firstChar)}.json`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          strokes?: string[];
          medians?: number[][][];
        };
        if (Array.isArray(json.strokes) && json.strokes.length > 0) {
          paths = json.strokes;
          medians = json.medians ?? [];
          viewBox = "0 0 1024 1024";
          source = "hanzi-writer-data";
        }
      }
    } catch {
      // Ignore
    }
  }

  if (paths.length === 0) {
    return jsonError(
      "STROKE_NOT_FOUND",
      `Chưa tìm thấy dữ liệu thứ tự nét cho '${firstChar}'.`,
      404
    );
  }

  if (isPostgresConfigured()) {
    try {
      await getPgPool().query(
        `insert into character_strokes (glyph, language_code, stroke_count, paths, medians, view_box, source)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (glyph) do nothing`,
        [
          firstChar,
          lang,
          paths.length,
          JSON.stringify(paths),
          JSON.stringify(medians),
          viewBox,
          source,
        ]
      );
    } catch {
      // Cache write failure is non-fatal
    }
  }

  return NextResponse.json({
    glyph: firstChar,
    languageCode: lang,
    strokeCount: paths.length,
    paths,
    medians,
    viewBox,
    source,
  });
}
