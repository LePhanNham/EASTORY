import { isSupabaseConfigured } from "@/lib/env";
import { LocalDevRepository } from "./local-repo";
import { SupabaseRepository } from "./supabase-repo";
import type { EastoryRepository } from "./types";

const localRepo = new LocalDevRepository();
const supabaseRepo = new SupabaseRepository();

export function getRepository(): EastoryRepository {
  return isSupabaseConfigured() ? supabaseRepo : localRepo;
}
