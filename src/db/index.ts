import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForDatabase = globalThis as unknown as { pool?: Pool };

export function getDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  const pool = globalForDatabase.pool ?? new Pool({ connectionString });
  if (process.env.NODE_ENV !== "production") {
    globalForDatabase.pool = pool;
  }

  return drizzle(pool, { schema });
}
