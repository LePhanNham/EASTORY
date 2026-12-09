export type StorageMode = "supabase" | "postgres" | "local-dev";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getStorageMode(): StorageMode {
  if (isSupabaseConfigured()) return "supabase";
  if (isPostgresConfigured()) return "postgres";
  return "local-dev";
}

export function getSessionSecret(): string {
  return (
    process.env.EASTORY_SESSION_SECRET ||
    "eastory-local-dev-secret-change-in-production"
  );
}
