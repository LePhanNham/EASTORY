import { Pool } from "pg";

const globalForPg = globalThis as unknown as {
  eastoryPgPool?: Pool;
};

export function getPgPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }
  if (!globalForPg.eastoryPgPool) {
    globalForPg.eastoryPgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  }
  return globalForPg.eastoryPgPool;
}
