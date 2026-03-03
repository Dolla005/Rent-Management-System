import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber } from "@/lib/utils";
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
  let status = payment.status;
  // When marking as paid: status must be "paid" — never let body.status overwrite
  if (body.paidDate && !payment.paidDate) {
    receiptNumber = generateReceiptNumber();
    status = "paid";
  } else if (body.status) {
    status = body.status;
  }
  // Paid payments (have paidDate) must always show as paid
  const willHavePaidDate = body.paidDate !== undefined ? !!body.paidDate : !!payment.paidDate;
  if (willHavePaidDate) status = "paid";
  if (status === "paid" && !receiptNumber) receiptNumber = generateReceiptNumber();
  const updated = await prisma.payment.update({
    where: { id },
    data: {
      ...(body.amount !== undefined ? { amount: parseFloat(body.amount) } : {}),
      ...(body.paidDate !== undefined ? { paidDate: body.paidDate ? new Date(body.paidDate) : null } : {}),
      ...(body.paymentMethod !== undefined ? { paymentMethod: body.paymentMethod } : {}),
      ...(body.lateFee !== undefined ? { lateFee: parseFloat(body.lateFee) } : {}),
      ...(body.notes !== undefined ? { notes: body.notes } : {}),
      status, receiptNumber,
    },
    include: { tenant: { include: { property: true } } },
  });
  if (status === "paid" && receiptNumber && payment.status !== "paid") void sendReceiptEmail(id);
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
