import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForDatabase = globalThis as unknown as { pool?: Pool };

export function getDatabase() {
  const connectionString =
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@127.0.0.1:5432/sacco_erp";

  const pool = globalForDatabase.pool ?? new Pool({ connectionString });
  globalForDatabase.pool = pool;

  return drizzle(pool, { schema });
}
