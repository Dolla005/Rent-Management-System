import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const property = await prisma.property.findFirst({
    where: { id, landlordId: userId },
    include: { tenants: { orderBy: { createdAt: "desc" }, include: { payments: { orderBy: { dueDate: "desc" }, take: 1 } } } },
  });
  if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
  return NextResponse.json(property);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const property = await prisma.property.findFirst({ where: { id, landlordId: userId } });
  if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
  await prisma.property.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
