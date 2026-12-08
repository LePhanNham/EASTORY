import { NextResponse } from "next/server";
import { clearLocalSessionCookie } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase?.auth.signOut();
  }
  await clearLocalSessionCookie();
  return NextResponse.json({ ok: true });
}
