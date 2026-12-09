import { NextResponse } from "next/server";
import { getPgPool } from "@/lib/db/pool";
import { getStorageMode } from "@/lib/env";

export async function GET() {
  const mode = getStorageMode();
  let dbConnected = true;

  if (mode === "postgres") {
    try {
      await getPgPool().query("SELECT 1");
    } catch {
      dbConnected = false;
    }
  }

  return NextResponse.json({
    ok: dbConnected,
    mode,
    dbConnected,
    timestamp: new Date().toISOString(),
  });
}
