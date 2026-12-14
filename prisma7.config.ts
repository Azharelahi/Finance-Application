import "dotenv/config";
import { defineConfig, env } from "prisma/config";

function normalizeUrl(raw: string): string {
  try {
    const parsed = new URL(raw);
    // Supabase transaction pooler (port 6543) cannot run migrations/transactions;
    // the session pooler is the same host on port 5432.
    if (parsed.port === "6543" && parsed.hostname.includes("pooler")) {
      parsed.port = "5432";
      parsed.searchParams.delete("pgbouncer");
      return parsed.toString();
    }
    return raw;
  } catch {
    return raw;
  }
}

const datasourceUrl = normalizeUrl(process.env.DIRECT_URL || process.env.DATABASE_URL || env("DATABASE_URL"));

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: datasourceUrl,
  },
});
