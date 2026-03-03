import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { submitOrder } from "@/lib/pesapal";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { tenantId, amount, month, year } = await req.json();
    if (!tenantId || !amount || !month || !year) {
      return NextResponse.json({ error: "Missing tenantId, amount, month, year" }, { status: 400 });
    }

    const ipnId = process.env.PESAPAL_IPN_ID;
    if (!ipnId) return NextResponse.json({ error: "PESAPAL_IPN_ID not configured" }, { status: 500 });

    const tenant = await prisma.tenant.findFirst({
      where: { id: tenantId, landlordId: userId },
      include: { property: { select: { name: true } } },
    });
    if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

    const baseUrl = process.env.NEXTAUTH_URL || "";
    const dueDate = new Date(parseInt(year), parseInt(month) - 1, tenant.dueDay);

    let payment = await prisma.payment.findFirst({
      where: { tenantId, month: month.toString(), year: parseInt(year), landlordId: userId },
    });

    if (!payment) {
      payment = await prisma.payment.create({
        data: {
          tenantId,
          landlordId: userId,
          amount: parseFloat(amount),
          dueDate,
          status: "pending",
          month: month.toString(),
          year: parseInt(year),
          notes: "Initiated via Pesapal",
        },
      });
    }

    const orderId = "PAY-" + payment.id;
    const result = await submitOrder({
      id: orderId,
      amount: parseFloat(amount),
      description: "Rent " + month + "/" + year + " - " + tenant.property.name,
      callbackUrl: baseUrl + "/payments/pesapal-callback?paymentId=" + payment.id,
      notificationId: ipnId,
      email: tenant.email || undefined,
      phone: tenant.phone || undefined,
      firstName: tenant.name.split(" ")[0],
      lastName: tenant.name.split(" ").slice(1).join(" ") || tenant.name,
    });

    return NextResponse.json({ redirect_url: result.redirect_url, paymentId: payment.id });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Create order failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
