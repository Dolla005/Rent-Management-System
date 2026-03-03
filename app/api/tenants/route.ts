import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureCurrentMonthPayments } from "@/lib/ensure-payments";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureCurrentMonthPayments(userId);

  const { searchParams } = new URL(req.url);
  const propertyId = searchParams.get("propertyId");
  const status = searchParams.get("status");
  const tenants = await prisma.tenant.findMany({
    where: { landlordId: userId, ...(propertyId ? { propertyId } : {}), ...(status ? { status } : {}) },
    include: { property: { select: { id: true, name: true, address: true } }, payments: { orderBy: { dueDate: "desc" }, take: 3 } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(tenants);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { name, email, phone, unitNumber, monthlyRent, leaseStart, leaseEnd, dueDay, propertyId, notes } = await req.json();
    if (!name || !monthlyRent || !leaseStart || !propertyId) return NextResponse.json({ error: "Name, monthly rent, lease start, and property are required" }, { status: 400 });
    const property = await prisma.property.findFirst({ where: { id: propertyId, landlordId: userId } });
    if (!property) return NextResponse.json({ error: "Property not found" }, { status: 404 });
    const tenant = await prisma.tenant.create({
      data: { name, email: email || null, phone: phone || null, unitNumber: unitNumber || null, monthlyRent: parseFloat(monthlyRent), leaseStart: new Date(leaseStart), leaseEnd: leaseEnd ? new Date(leaseEnd) : null, dueDay: parseInt(dueDay) || 1, propertyId, landlordId: userId, notes: notes || null },
    });
    return NextResponse.json(tenant, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
