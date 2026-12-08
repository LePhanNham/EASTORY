import { NextResponse } from "next/server";
import { checkRateLimit, jsonError } from "@/lib/api/helpers";
import { setLocalSessionCookie } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/repositories";
import { loginSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!checkRateLimit(`login:${ip}`, 30, 60000)) {
    return jsonError("RATE_LIMITED", "Thử lại sau ít phút.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Vui lòng kiểm tra email và mật khẩu."
    );
  }

  const repo = getRepository();
  const profile = await repo.authenticateUser(parsed.data);
  if (!profile) {
    return jsonError("INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.", 401);
  }

  if (!isSupabaseConfigured()) {
    await setLocalSessionCookie(profile.id);
  }

  return NextResponse.json({ user: profile });
}
