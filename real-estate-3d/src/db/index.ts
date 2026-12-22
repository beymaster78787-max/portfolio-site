import { drizzle, NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  drizzleDb?: NodePgDatabase<typeof schema>;
};

export function hasPostgresConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(url && (url.startsWith("postgres://") || url.startsWith("postgresql://")));
}

export function getDb(): NodePgDatabase<typeof schema> | null {
  if (!hasPostgresConfigured()) return null;
  if (!globalForDb.pgPool) {
    globalForDb.pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
      connectionTimeoutMillis: 3000,
    });
  }
  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = drizzle(globalForDb.pgPool, { schema });
  }
  return globalForDb.drizzleDb;
}
