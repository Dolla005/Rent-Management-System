import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTransactionStatus } from "@/lib/pesapal";
import { generateReceiptNumber, computePaymentStatus, paidAmountOf } from "@/lib/utils";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

export async function GET(req: NextRequest) {
  try {
    const orderTrackingId = req.nextUrl.searchParams.get("OrderTrackingId");
    const orderMerchantRef = req.nextUrl.searchParams.get("OrderMerchantReference");

    if (!orderTrackingId || !orderMerchantRef) {
      return NextResponse.json({ orderNotificationType: "IPNCHANGE", status: 500 });
    }

    const paymentId = orderMerchantRef.startsWith("PAY-") ? orderMerchantRef.slice(4) : orderMerchantRef;

    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { tenant: { select: { name: true } } },
    });

    if (!payment) {
      return NextResponse.json({ orderNotificationType: "IPNCHANGE", orderTrackingId, orderMerchantReference: orderMerchantRef, status: 200 });
    }

    if (payment.status === "paid" && payment.externalId) {
      return NextResponse.json({ orderNotificationType: "IPNCHANGE", orderTrackingId, orderMerchantReference: orderMerchantRef, status: 200 });
    }

    const status = await getTransactionStatus(orderTrackingId);

    if (status.status_code === 1 && status.payment_status_description === "Completed") {
      const totalDue = payment.amount + payment.lateFee;
      const amountPaid = paidAmountOf(payment) + (status.amount || totalDue);
      await prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: computePaymentStatus(payment.dueDate, totalDue, amountPaid),
          amountPaid,
          paidDate: new Date(),
          paymentMethod: status.payment_method || "Pesapal",
          receiptNumber: payment.receiptNumber || generateReceiptNumber(),
          externalId: orderTrackingId,
          notes: "Pesapal. Order: " + orderTrackingId + (status.confirmation_code ? ". Confirmation: " + status.confirmation_code : ""),
        },
      });
      console.log("[Pesapal] Payment recorded for " + payment.tenant.name + ". Order: " + orderTrackingId);
      void sendReceiptEmail(paymentId);
    }

    return NextResponse.json({
      orderNotificationType: "IPNCHANGE",
      orderTrackingId,
      orderMerchantReference: orderMerchantRef,
      status: 200,
    });
  } catch (err) {
    console.error("[Pesapal IPN Error]", err);
    return NextResponse.json({ orderNotificationType: "IPNCHANGE", status: 500 });
  }
}
