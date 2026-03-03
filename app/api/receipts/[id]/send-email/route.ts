import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: paymentId } = await params;
  if (!paymentId) return NextResponse.json({ error: "Missing payment id" }, { status: 400 });

  const payment = await prisma.payment.findFirst({ where: { id: paymentId, landlordId: userId } });
  if (!payment) return NextResponse.json({ error: "Payment not found" }, { status: 404 });

  const result = await sendReceiptEmail(paymentId);

  if (result.success) {
    return NextResponse.json({ success: true, message: result.message });
  }
  return NextResponse.json({ success: false, error: result.error, hint: result.hint }, { status: 400 });
}
