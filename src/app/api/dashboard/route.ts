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

  const repo = getRepository();
  const dashboard = await repo.getDashboardData(ctx.profile.id, languageCode);
  return NextResponse.json({ dashboard, session: ctx });
}
