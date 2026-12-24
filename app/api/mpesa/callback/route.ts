import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber, computePaymentStatus, paidAmountOf } from "@/lib/utils";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

interface MpesaCallbackItem {
  Name: string;
  Value: string | number;
}

interface MpesaCallback {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: {
        Item: MpesaCallbackItem[];
      };
    };
  };
}

export async function POST(req: NextRequest) {
  try {
    const body: MpesaCallback = await req.json();
    const callback = body.Body.stkCallback;

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = callback;

    // Find the payment that has this CheckoutRequestID stored in notes
    const payment = await prisma.payment.findFirst({
      where: {
        notes: { contains: CheckoutRequestID },
      },
      include: {
        tenant: { select: { name: true } },
      },
    });

    if (!payment) {
      // Log but return 200 so Safaricom doesn't retry
      console.log(`[M-Pesa Callback] No payment found for CheckoutRequestID: ${CheckoutRequestID}`);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    if (ResultCode === 0) {
      // Payment was SUCCESSFUL
      const items = CallbackMetadata?.Item || [];

      const getValue = (name: string) =>
        items.find((i) => i.Name === name)?.Value;

      const mpesaReceiptNumber = getValue("MpesaReceiptNumber") as string;
      const amount = getValue("Amount") as number;
      const transactionDate = getValue("TransactionDate") as number;
      const phoneNumber = getValue("PhoneNumber") as string;

      // Parse the transaction date from YYYYMMDDHHMMSS format
      const dateStr = transactionDate?.toString();
      let paidDate = new Date();
      if (dateStr && dateStr.length === 14) {
        paidDate = new Date(
          `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}T${dateStr.slice(8, 10)}:${dateStr.slice(10, 12)}:${dateStr.slice(12, 14)}`
        );
      }

      const receiptNumber = payment.receiptNumber || generateReceiptNumber();
      const totalDue = payment.amount + payment.lateFee;
      const amountPaid = paidAmountOf(payment) + (amount || totalDue);
      const status = computePaymentStatus(payment.dueDate, totalDue, amountPaid);

      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status,
          paidDate,
          amountPaid,
          paymentMethod: "M-Pesa",
          receiptNumber,
          notes: `M-Pesa receipt: ${mpesaReceiptNumber}. Phone: ${phoneNumber}. Auto-confirmed via STK Push.`,
        },
      });

      console.log(
        `[M-Pesa] ✅ Payment confirmed for ${payment.tenant.name}. M-Pesa Ref: ${mpesaReceiptNumber}`
      );
      void sendReceiptEmail(payment.id);
    } else {
      // Payment was FAILED or CANCELLED
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "pending",
          notes: `STK Push failed/cancelled: ${ResultDesc}. CheckoutRequestID: ${CheckoutRequestID}`,
        },
      });

      console.log(
        `[M-Pesa] ❌ Payment failed for ${payment.tenant.name}. Reason: ${ResultDesc}`
      );
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    console.error("[M-Pesa Callback Error]", err);
    // Always return 200 to prevent Safaricom from retrying
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }
}
