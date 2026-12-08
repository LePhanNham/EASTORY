import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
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
  const format = searchParams.get("format") === "csv" ? "csv" : "json";

  const repo = getRepository();
  const payload = await repo.getFlashcards(ctx.profile.id, { languageCode });

  if (format === "csv") {
    const escapeCsv = (val: string | null | undefined) => {
      const s = (val ?? "").replace(/"/g, '""');
      return `"${s}"`;
    };
    const header = "front_text,front_reading,back_meaning,example_text,deck_name";
    const rows = payload.cards.map((c) =>
      [
        escapeCsv(c.front_text),
        escapeCsv(c.front_reading),
        escapeCsv(c.back_meaning),
        escapeCsv(c.example_text),
        escapeCsv(c.deck_name),
      ].join(",")
    );
    const csv = [header, ...rows].join("\n");
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="eastory-flashcards-${languageCode}.csv"`,
      },
    });
  }

  return new NextResponse(JSON.stringify(payload.cards, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="eastory-flashcards-${languageCode}.json"`,
    },
  });
}
