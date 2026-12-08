import { NextResponse } from "next/server";
import { checkRateLimit, jsonError } from "@/lib/api/helpers";
import { setLocalSessionCookie } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepository } from "@/lib/repositories";
import { registerSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") ?? "local";
  if (!checkRateLimit(`register:${ip}`, 20, 60000)) {
    return jsonError("RATE_LIMITED", "Thao tác quá nhanh, vui lòng thử lại sau.", 429);
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu gửi lên không hợp lệ.");
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ."
    );
  }

  try {
    const repo = getRepository();
    const profile = await repo.registerUser(parsed.data);
    if (!isSupabaseConfigured()) {
      await setLocalSessionCookie(profile.id);
    }
    return NextResponse.json({ user: profile }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "EMAIL_EXISTS") {
      return jsonError("EMAIL_EXISTS", "Email này đã được đăng ký.", 409);
    }
    return jsonError(
      "REGISTER_FAILED",
      err instanceof Error ? err.message : "Không thể đăng ký tài khoản.",
      500
    );
  }
}
