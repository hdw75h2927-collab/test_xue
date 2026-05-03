import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

function getPoolConfig(): pg.PoolConfig {
  const password = process.env.SUPABASE_DB_PASSWORD;
  const raw = process.env.SUPABASE_POOLER_URL || process.env.SUPABASE_URL || process.env.DATABASE_URL;

  if (!raw) throw new Error("SUPABASE_POOLER_URL or DATABASE_URL must be set");

  // If separate password provided, parse URL and override password field directly
  if (password) {
    try {
      const u = new URL(raw);
      return {
        host: u.hostname,
        port: parseInt(u.port) || 5432,
        user: u.username,
        password: password,           // raw string, no encoding needed
        database: u.pathname.replace(/^\//, ""),
        ssl: { rejectUnauthorized: false },
      };
    } catch {
      // fall through
    }
  }

  // Fallback: use connection string as-is
  return {
    connectionString: raw,
    ssl: { rejectUnauthorized: false },
  };
}

export const pool = new Pool(getPoolConfig());
export const db = drizzle(pool, { schema });

export * from "./schema";
