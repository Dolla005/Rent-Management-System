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

/** Turns a database error into a clear message the user can act on. */
export function describeDatabaseError(error: unknown): string | null {
  const configError = databaseUrlError();
  if (configError) return configError;
  const code = (error as { code?: string })?.code;
  const message = error instanceof Error ? error.message : String(error);
  if (code === "P2021" || code === "P2022" || /does not exist/i.test(message)) {
    return "The database is not ready. Run `npx prisma db push` against the production DATABASE_URL, then try again.";
  }
  if (code === "P1000" || code === "P1001" || code === "P1017" || /ECONNREFUSED|ENOTFOUND|timeout|Connection terminated/i.test(message)) {
    return "The app cannot reach the database. Check DATABASE_URL in Vercel (database running, password and host correct), then redeploy.";
  }
  return null;
}
