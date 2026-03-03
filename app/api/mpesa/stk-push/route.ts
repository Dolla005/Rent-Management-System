import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { initiateStkPush } from "@/lib/mpesa";
import { generateReceiptNumber } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { tenantId, amount, phone, month, year, dueDate, lateFee } = await req.json();

    if (!tenantId || !amount || !phone || !month || !year || !dueDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, landlordId: userId },
      include: { property: { select: { name: true } } },
    });

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
    }

    const totalAmount = parseFloat(amount) + (parseFloat(lateFee) || 0);
    const accountRef = `RENT-${tenant.name.split(" ")[0].toUpperCase().slice(0, 6)}`;
    const desc = `Rent ${month}/${year} - ${tenant.property.name}`;

    // Create a pending payment record first
    const existingPayment = await prisma.payment.findFirst({
      where: { tenantId, month: month.toString(), year: parseInt(year), landlordId: userId },
    });

    let paymentId: string;

    if (existingPayment) {
      paymentId = existingPayment.id;
    } else {
      const payment = await prisma.payment.create({
        data: {
          tenantId,
          landlordId: userId,
          amount: parseFloat(amount),
          dueDate: new Date(dueDate),
          lateFee: parseFloat(lateFee) || 0,
          status: "pending",
          month: month.toString(),
          year: parseInt(year),
          notes: "Initiated via M-Pesa STK Push",
        },
      });
      paymentId = payment.id;
    }

    // Trigger STK Push
    const stkResponse = await initiateStkPush({
      phone,
      amount: totalAmount,
      accountReference: accountRef,
      transactionDesc: desc,
    });

    // Store the checkout request ID for callback matching
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        notes: `STK Push sent. CheckoutRequestID: ${stkResponse.CheckoutRequestID}`,
      },
    });

    return NextResponse.json({
      success: true,
      message: stkResponse.CustomerMessage,
      checkoutRequestId: stkResponse.CheckoutRequestID,
      paymentId,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "M-Pesa request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
