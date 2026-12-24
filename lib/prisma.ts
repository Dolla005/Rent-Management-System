import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getDatabaseUrl, databaseUrlError } from "@/lib/db-url";
import { ensureDatabaseSchema } from "@/lib/ensure-db";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export function createPrismaClient() {
  const configError = databaseUrlError();
  if (configError) throw new Error(configError);
  const connectionString = getDatabaseUrl()!;
  const adapter = new PrismaPg({ connectionString });
  return new PrismaClient({ adapter });
}

const basePrisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = basePrisma;

// Every query first makes sure the tables exist. This creates the schema on a
// fresh database even when it could not be pushed at build time.
export const prisma = basePrisma.$extends({
  query: {
    async $allOperations({ args, query }) {
      await ensureDatabaseSchema(basePrisma);
      return query(args);
    },
  },
});
