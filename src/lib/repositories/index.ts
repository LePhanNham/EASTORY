import { getStorageMode } from "@/lib/env";
import { LocalDevRepository } from "./local-repo";
import { PostgresRepository } from "./postgres-repo";
import { SupabaseRepository } from "./supabase-repo";
import type { EastoryRepository } from "./types";

const localRepo = new LocalDevRepository();
const postgresRepo = new PostgresRepository();
const supabaseRepo = new SupabaseRepository();

export function getRepository(): EastoryRepository {
  const mode = getStorageMode();
  if (mode === "supabase") return supabaseRepo;
  if (mode === "postgres") return postgresRepo;
  return localRepo;
}
