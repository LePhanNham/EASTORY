import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { ensureAndGetPassport } from "@/lib/signature/passport-service";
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

  const passport = await ensureAndGetPassport(ctx.profile.id, languageCode);
  return NextResponse.json({ passport });
}
