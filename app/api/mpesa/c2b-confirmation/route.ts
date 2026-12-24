import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateReceiptNumber, computePaymentStatus, paidAmountOf, balanceOf } from "@/lib/utils";
import { sendReceiptEmail } from "@/lib/send-receipt-email";

/** C2B Pay Bill confirmation - called by Safaricom when tenant pays via Pay Bill (no prompts) */
interface C2bConfirmation {
  TransactionType: string;
  TransID: string;
  TransTime: string;
  TransAmount: string;
  BusinessShortCode: string;
  BillRefNumber: string;
  InvoiceNumber?: string;
  OrgAccountBalance?: string;
  ThirdPartyTransID?: string;
  MSISDN: string;
  FirstName?: string;
  MiddleName?: string;
  LastName?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body: C2bConfirmation = await req.json();
    const { TransID, BillRefNumber, TransAmount, TransTime, MSISDN, BusinessShortCode } = body;

    // Avoid duplicate processing
    const existing = await prisma.payment.findFirst({ where: { externalId: TransID } });
    if (existing) {
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    const amount = parseFloat(TransAmount);
    const tenantId = BillRefNumber.trim();

    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { property: { select: { name: true } } },
    });

    if (!tenant) {
      console.log(`[M-Pesa C2B] No tenant found for BillRefNumber: ${BillRefNumber}`);
      return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }

    // Parse TransTime (YYYYMMDDHHmmss)
    const dateStr = TransTime?.toString() || "";
    let paidDate = new Date();
    if (dateStr.length >= 14) {
      paidDate = new Date(
        `${dateStr.slice(0, 4)}-${dateStr.slice(4, 6)}-${dateStr.slice(6, 8)}T${dateStr.slice(8, 10)}:${dateStr.slice(10, 12)}:${dateStr.slice(12, 14)}`
      );
    }

    // Find unpaid payment matching amount (or closest), or create new for current month
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Oldest unpaid record with a remaining balance
    const unpaid = await prisma.payment.findMany({
      where: {
        tenantId,
        status: { in: ["pending", "overdue"] },
        landlordId: tenant.landlordId,
      },
      orderBy: { dueDate: "asc" },
    });
    let payment = unpaid.find(p => balanceOf(p) > 0) || null;

    if (!payment) {
      const dueDate = new Date(year, month - 1, tenant.dueDay);
      const totalDue = tenant.monthlyRent;
      payment = await prisma.payment.create({
        data: {
          tenantId,
          landlordId: tenant.landlordId,
          amount: totalDue,
          amountPaid: amount,
          dueDate,
          status: computePaymentStatus(dueDate, totalDue, amount),
          paidDate,
          paymentMethod: "M-Pesa",
          receiptNumber: generateReceiptNumber(),
          month: month.toString(),
          year,
          externalId: TransID,
          notes: `M-Pesa Pay Bill. TransID: ${TransID}. Phone: ${MSISDN}. Auto-recorded.`,
        },
      });
    } else {
      const totalDue = payment.amount + payment.lateFee;
      const amountPaid = paidAmountOf(payment) + amount;
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: computePaymentStatus(payment.dueDate, totalDue, amountPaid),
          amountPaid,
          paidDate,
          paymentMethod: "M-Pesa",
          receiptNumber: payment.receiptNumber || generateReceiptNumber(),
          externalId: TransID,
          notes: `M-Pesa Pay Bill. TransID: ${TransID}. Phone: ${MSISDN}. Auto-recorded.`,
        },
      });
    }

    console.log(`[M-Pesa C2B] ✅ Payment recorded for ${tenant.name}. TransID: ${TransID}`);
    void sendReceiptEmail(payment.id);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  } catch (err) {
    console.error("[M-Pesa C2B Confirmation Error]", err);
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }
}
