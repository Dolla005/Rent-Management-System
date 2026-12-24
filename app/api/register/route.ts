import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { databaseUrlError } from "@/lib/db-url";

function databaseErrorResponse(error: unknown): { error: string; status: number } | null {
  const configError = databaseUrlError();
  if (configError) return { error: configError, status: 500 };
  const code = (error as { code?: string })?.code;
  const message = error instanceof Error ? error.message : String(error);
  if (code === "P2021" || code === "P2022" || /does not exist/i.test(message)) {
    return { error: "The database is not ready. Run `npx prisma db push` against the production DATABASE_URL, then try again.", status: 500 };
  }
  if (code === "P1000" || code === "P1001" || code === "P1017" || /ECONNREFUSED|ENOTFOUND|timeout|Connection terminated/i.test(message)) {
    return { error: "The app cannot reach the database. Check DATABASE_URL in Vercel (database running, password and host correct), then redeploy.", status: 500 };
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const { name, email, password, phone, businessName } = await req.json();
    if (!name || !email || !password) return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existing) return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email: normalizedEmail, password: hashedPassword, phone: phone || null, businessName: businessName || null },
      select: { id: true, name: true, email: true },
    });
    return NextResponse.json(user, { status: 201 });
  } catch (error) {
    console.error("[register] failed:", error);
    const dbError = databaseErrorResponse(error);
    if (dbError) return NextResponse.json({ error: dbError.error }, { status: dbError.status });
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
