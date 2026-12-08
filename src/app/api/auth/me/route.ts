import { NextResponse } from "next/server";
import { requireSession } from "@/lib/api/helpers";
import { isSupabaseConfigured } from "@/lib/env";

export async function GET() {
  const { ctx, error } = await requireSession();
  if (error) return error;

  return NextResponse.json({
    ...ctx,
    storageMode: isSupabaseConfigured() ? "supabase" : "local-dev",
  });
}
