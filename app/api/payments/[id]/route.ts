import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber, computePaymentStatus, paidAmountOf } from "@/lib/utils";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const payment = await prisma.payment.findFirst({
    where: { id, landlordId: userId },
    include: { tenant: { include: { property: true } }, landlord: { select: { name: true, businessName: true, email: true, phone: true } } },
  });
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  return NextResponse.json(payment);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const payment = await prisma.payment.findFirst({ where: { id, landlordId: userId } });
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  const body = await req.json();

  let receiptNumber = payment.receiptNumber;
  let amountDue = body.amount !== undefined ? parseFloat(body.amount) : payment.amount;
  const lateFee = body.lateFee !== undefined ? parseFloat(body.lateFee) : payment.lateFee;
  let amountPaid = body.amountPaid !== undefined ? parseFloat(body.amountPaid) : paidAmountOf(payment);
  const dueDate = body.dueDate !== undefined ? new Date(body.dueDate) : payment.dueDate;

  // "Mark as paid" without an explicit paid amount means the full balance was settled.
  if (body.paidDate && body.amountPaid === undefined && body.amount === undefined) {
    amountPaid = amountDue + lateFee;
  }
  if (body.status === "paid" && body.amountPaid === undefined) {
    amountPaid = amountDue + lateFee;
  }
  const status = computePaymentStatus(dueDate, amountDue + lateFee, amountPaid);
  if (amountPaid > 0 && !receiptNumber) receiptNumber = generateReceiptNumber();
  if (amountPaid <= 0) amountPaid = 0;

  const updated = await prisma.payment.update({
    where: { id },
    data: {
      amount: amountDue,
      amountPaid,
      ...(body.paidDate !== undefined ? { paidDate: body.paidDate ? new Date(body.paidDate) : null } : {}),
      ...(body.paymentMethod !== undefined ? { paymentMethod: body.paymentMethod } : {}),
      lateFee,
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      status, receiptNumber,
    },
    include: { tenant: { include: { property: true } } },
  });
  if (receiptNumber && !payment.receiptNumber) void sendReceiptEmail(id);
  return NextResponse.json(updated);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const payment = await prisma.payment.findFirst({ where: { id, landlordId: userId } });
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  await prisma.payment.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
