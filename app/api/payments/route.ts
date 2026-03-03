import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber } from "@/lib/utils";
import { ensureCurrentMonthPayments } from "@/lib/ensure-payments";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureCurrentMonthPayments(userId);

  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenantId");
  const status = searchParams.get("status");
  const month = searchParams.get("month");
  const year = searchParams.get("year");
  const payments = await prisma.payment.findMany({
    where: { landlordId: userId, ...(tenantId ? { tenantId } : {}), ...(status ? { status } : {}), ...(month ? { month } : {}), ...(year ? { year: parseInt(year) } : {}) },
    include: { tenant: { select: { id: true, name: true, unitNumber: true, property: { select: { id: true, name: true } } } } },
    orderBy: { dueDate: "desc" },
  });
  return NextResponse.json(payments);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { tenantId, amount, dueDate, paidDate, paymentMethod, lateFee, notes, month, year } = await req.json();
    if (!tenantId || !amount || !dueDate || !month || !year) return NextResponse.json({ error: "Tenant, amount, due date, month, and year are required" }, { status: 400 });
    const tenant = await prisma.tenant.findFirst({ where: { id: tenantId, landlordId: userId } });
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    const due = new Date(dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    const status = paidDate ? "paid" : due < today ? "overdue" : "pending";
    const receiptNumber = paidDate ? generateReceiptNumber() : null;
    const payment = await prisma.payment.create({
      data: { tenantId, landlordId: userId, amount: parseFloat(amount), dueDate: new Date(dueDate), paidDate: paidDate ? new Date(paidDate) : null, paymentMethod: paymentMethod || null, lateFee: lateFee ? parseFloat(lateFee) : 0, status, receiptNumber, notes: notes || null, month: month.toString(), year: parseInt(year) },
      include: { tenant: { select: { name: true, property: { select: { name: true } } } } },
    });
    if (status === "paid" && receiptNumber) void sendReceiptEmail(payment.id);
    return NextResponse.json(payment, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
