import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

function buildConnectionString(): string {
  const raw = process.env.SUPABASE_POOLER_URL || process.env.SUPABASE_URL || process.env.DATABASE_URL;
  if (!raw) throw new Error("SUPABASE_POOLER_URL or DATABASE_URL must be set");

  // Auto-encode password if it contains special characters
  try {
    const u = new URL(raw);
    if (u.password) {
      // Re-encode password in case it has unencoded special chars
      const encoded = encodeURIComponent(decodeURIComponent(u.password));
      u.password = encoded;
      return u.toString();
    }
  } catch {
    // URL parse failed — return as-is
  }
  return raw;
}

const connectionString = buildConnectionString();

export const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});
export const db = drizzle(pool, { schema });

export * from "./schema";
