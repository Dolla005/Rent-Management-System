import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const rule = await prisma.lateFeeRule.findUnique({ where: { landlordId: userId } });
  return NextResponse.json(rule || { type: "flat", amount: 0, gracePeriodDays: 5 });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { type, amount, gracePeriodDays } = await req.json();
    const rule = await prisma.lateFeeRule.upsert({
      where: { landlordId: userId },
      update: { type: type || "flat", amount: parseFloat(amount) || 0, gracePeriodDays: parseInt(gracePeriodDays) || 5 },
      create: { landlordId: userId, type: type || "flat", amount: parseFloat(amount) || 0, gracePeriodDays: parseInt(gracePeriodDays) || 5 },
    });
    return NextResponse.json(rule);
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
