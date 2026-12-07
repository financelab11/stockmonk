/**
 * Applies the Alpha migration to the configured Supabase Postgres database.
 *
 * Run: pnpm alpha:migrate
 */
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";

async function main() {
  if (!process.env.SUPABASE_DB_PASSWORD) {
    throw new Error("SUPABASE_DB_PASSWORD is not configured");
  }
  const client = new Client({
    host:
      process.env.SUPABASE_DB_HOST ||
      "aws-0-ap-northeast-1.pooler.supabase.com",
    port: 6543,
    user: process.env.SUPABASE_DB_USER || "postgres.fqzfmvnmmiisvtgnsyqa",
    password: process.env.SUPABASE_DB_PASSWORD,
    database: "postgres",
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15_000,
  });
  await client.connect();
  try {
    const file = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "202612070001_alpha.sql",
    );
    const sql = fs.readFileSync(file, "utf8");
    await client.query(sql);
    console.log("[alpha:migrate] applied 202612070001_alpha.sql");
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
