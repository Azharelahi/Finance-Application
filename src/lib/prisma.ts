import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function resolveDatabaseUrl(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("DATABASE_URL is not configured");
  }
  try {
    const parsed = new URL(raw);
    // Supabase's transaction pooler (port 6543) cannot run DB transactions,
    // which sign-up requires. The session pooler is the same host on port
    // 5432 and supports them, so rewrite automatically. This lets the app
    // work with Vercel-managed DATABASE_URL values without manual edits.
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

function createPrismaClient() {
  const connectionString = resolveDatabaseUrl();

  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

// Next.js development hot reload can preserve a PrismaClient created from the
// previous schema. Replace that cached client after generating new models.
const cachedClient = globalForPrisma.prisma as
  | (PrismaClient & { financeAccount?: unknown; category?: unknown })
  | undefined;

export const prisma = cachedClient?.financeAccount && cachedClient.category
  ? cachedClient
  : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
