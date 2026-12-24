import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { describeDatabaseError } from "@/lib/db-url";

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
    const dbError = describeDatabaseError(error);
    if (dbError) return NextResponse.json({ error: dbError }, { status: 500 });
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
