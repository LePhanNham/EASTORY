import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/helpers";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validation/schemas";

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("INVALID_JSON", "Dữ liệu không hợp lệ.");
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Email không hợp lệ."
    );
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.resetPasswordForEmail(parsed.data.email);
    }
    return NextResponse.json({
      ok: true,
      message:
        "Nếu email tồn tại trong hệ thống, liên kết đặt lại mật khẩu đã được gửi.",
    });
  }

  return NextResponse.json({
    ok: true,
    mode: "local-dev",
    message:
      "Chế độ Local Dev chưa kết nối SMTP/Supabase Auth. Bạn có thể đăng nhập bằng tài khoản demo (hocvien@eastory.vn / Eastory123!) hoặc tạo tài khoản mới.",
  });
}
