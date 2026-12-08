import { NextResponse } from "next/server";
import { getSessionUserId, isStaffRole } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";
import type { UserSessionContext } from "@/lib/repositories/types";

const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, limit = 60, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateMap.get(key);
  if (!entry || entry.resetAt <= now) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) {
    return false;
  }
  entry.count += 1;
  return true;
}

export function jsonError(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function requireSession(): Promise<
  { ctx: UserSessionContext; error?: never } | { ctx?: never; error: NextResponse }
> {
  const userId = await getSessionUserId();
  if (!userId) {
    return {
      error: jsonError("UNAUTHORIZED", "Vui lòng đăng nhập để tiếp tục.", 401),
    };
  }
  const repo = getRepository();
  const ctx = await repo.getUserContext(userId);
  if (!ctx) {
    return {
      error: jsonError("UNAUTHORIZED", "Phiên đăng nhập không hợp lệ.", 401),
    };
  }
  return { ctx };
}

export async function requireStaffSession(): Promise<
  { ctx: UserSessionContext; error?: never } | { ctx?: never; error: NextResponse }
> {
  const res = await requireSession();
  if (res.error) return res;
  if (!isStaffRole(res.ctx.profile.role)) {
    return {
      error: jsonError(
        "FORBIDDEN",
        "Bạn không có quyền truy cập khu vực quản trị.",
        403
      ),
    };
  }
  return res;
}
