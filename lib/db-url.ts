/**
 * Returns the PostgreSQL connection string from the environment.
 * Supports the variable names used by Neon, Vercel Postgres and Prisma Postgres.
 */
export function getDatabaseUrl(): string | undefined {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.DATABASE_URL_POOLED,
    process.env.PRISMA_DATABASE_URL,
  ];
  return candidates.find(v => typeof v === "string" && v.length > 0 && !v.startsWith("file:"));
}

export function databaseUrlError(): string | null {
  const url = getDatabaseUrl();
  if (!url) return "Database is not configured: set DATABASE_URL (or POSTGRES_URL) to a PostgreSQL connection string in Vercel, then redeploy.";
  if (!/^postgres(ql)?:\/\//.test(url)) return "DATABASE_URL is not a valid PostgreSQL connection string. It must start with postgresql:// or postgres://.";
  return null;
}
