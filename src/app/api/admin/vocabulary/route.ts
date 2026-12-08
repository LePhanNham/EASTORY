import { NextResponse } from "next/server";
import { z } from "zod";
import { jsonError, requireStaffSession } from "@/lib/api/helpers";
import { getRepository } from "@/lib/repositories";
import { adminVocabularySchema } from "@/lib/validation/schemas";
import type { LanguageCode } from "@/types/domain";

export async function GET(req: Request) {
  const { ctx, error } = await requireStaffSession();
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const langParam = searchParams.get("language");
  const languageCode: LanguageCode =
    langParam === "zh" || langParam === "ja" ? langParam : "ja";

  const repo = getRepository();
  const items = await repo.getVocabularyList(ctx.profile.id, { languageCode });
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  const { error } = await requireStaffSession();
  if (error) return error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  if (typeof body === "object" && body !== null && "items" in body) {
    const batchSchema = z.object({
      items: z.array(adminVocabularySchema).min(1).max(200),
    });
    const parsedBatch = batchSchema.safeParse(body);
    if (!parsedBatch.success) {
      return jsonError(
        "VALIDATION_ERROR",
        parsedBatch.error.issues[0]?.message ?? "Dữ liệu import không hợp lệ."
      );
    }
    const repo = getRepository();
    const created = await repo.importVocabularyBatch(parsedBatch.data.items);
    return NextResponse.json(
      { importedCount: created.length, items: created },
      { status: 201 }
    );
  }

  const parsed = adminVocabularySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu từ vựng không hợp lệ."
    );
  }

  const repo = getRepository();
  const item = await repo.createVocabulary(parsed.data);
  return NextResponse.json({ item }, { status: 201 });
}
