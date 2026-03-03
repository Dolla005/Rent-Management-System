import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const properties = await prisma.property.findMany({
    where: { landlordId: userId },
    include: { tenants: { where: { status: "active" }, select: { id: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(properties);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { name, address, type } = await req.json();
    if (!name || !address) return NextResponse.json({ error: "Name and address are required" }, { status: 400 });
    const property = await prisma.property.create({ data: { name, address, type: type || "apartment", landlordId: userId } });
    return NextResponse.json(property, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
