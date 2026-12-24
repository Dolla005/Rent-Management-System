import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber, computePaymentStatus, paidAmountOf } from "@/lib/utils";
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

    const monthStr = month.toString();
    const yearInt = parseInt(year);
    const due = new Date(dueDate);
    const inputAmount = parseFloat(amount);
    const inputLateFee = lateFee !== undefined && lateFee !== "" ? parseFloat(lateFee) : 0;

    // If a payment already exists for this tenant+month+year, update it instead of creating a duplicate
    const existing = await prisma.payment.findFirst({
      where: { tenantId, landlordId: userId, month: monthStr, year: yearInt },
    });

    let dueAmount: number;
    let amountPaid: number;
    let lateFeeValue: number;
    let status: string;

    if (paidDate) {
      // The entered amount is the money received now. The rent due stays the full rent for the month.
      dueAmount = existing ? existing.amount : tenant.monthlyRent;
      amountPaid = (existing ? paidAmountOf(existing) : 0) + inputAmount;
      lateFeeValue = Math.max(existing?.lateFee ?? 0, inputLateFee);
      status = computePaymentStatus(due, dueAmount + lateFeeValue, amountPaid);
    } else {
      // Not paid: the entered amount is the rent due for the month.
      dueAmount = inputAmount;
      amountPaid = existing ? paidAmountOf(existing) : 0;
      lateFeeValue = inputLateFee;
      status = computePaymentStatus(due, dueAmount + lateFeeValue, amountPaid);
    }

    const receiptNumber = amountPaid > 0 ? existing?.receiptNumber ?? generateReceiptNumber() : existing?.receiptNumber ?? null;

    const paymentData = {
      amount: dueAmount,
      amountPaid,
      dueDate: new Date(dueDate),
      paidDate: paidDate ? new Date(paidDate) : null,
      paymentMethod: amountPaid > 0 ? paymentMethod || existing?.paymentMethod || null : paymentMethod || null,
      lateFee: lateFeeValue,
      status,
      receiptNumber,
      notes: notes || existing?.notes || null,
      month: monthStr,
      year: yearInt,
    };

    let payment;
    if (existing) {
      payment = await prisma.payment.update({
        where: { id: existing.id },
        data: paymentData,
        include: { tenant: { select: { name: true, property: { select: { name: true } } } } },
      });
    } else {
      payment = await prisma.payment.create({
        data: { tenantId, landlordId: userId, ...paymentData },
        include: { tenant: { select: { name: true, property: { select: { name: true } } } } },
      });
    }

    // Email the receipt when a new receipt was created for money received.
    if (receiptNumber && !existing?.receiptNumber) void sendReceiptEmail(payment.id);
    return NextResponse.json(payment, { status: existing ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
