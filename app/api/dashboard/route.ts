import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureCurrentMonthPayments } from "@/lib/ensure-payments";
import { paidAmountOf, balanceOf } from "@/lib/utils";

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await ensureCurrentMonthPayments(userId);

  const now = new Date();
  const currentMonth = (now.getMonth() + 1).toString();
  const currentYear = now.getFullYear();

  const [totalProperties, totalTenants, currentMonthPayments, overduePayments, recentPayments] = await Promise.all([
    prisma.property.count({ where: { landlordId: userId } }),
    prisma.tenant.count({ where: { landlordId: userId, status: "active" } }),
    prisma.payment.findMany({ where: { landlordId: userId, month: currentMonth, year: currentYear }, include: { tenant: { select: { name: true, unitNumber: true } } } }),
    prisma.payment.findMany({ where: { landlordId: userId, status: "overdue" }, include: { tenant: { select: { name: true, unitNumber: true, property: { select: { name: true } } } } }, orderBy: { dueDate: "asc" }, take: 10 }),
    prisma.payment.findMany({ where: { landlordId: userId, status: "paid" }, include: { tenant: { select: { name: true, property: { select: { name: true } } } } }, orderBy: { paidDate: "desc" }, take: 5 }),
  ]);

  const totalCollectedThisMonth = currentMonthPayments.reduce((sum, p) => sum + paidAmountOf(p), 0);
  const totalOutstanding = currentMonthPayments.reduce((sum, p) => sum + balanceOf(p), 0);
  const paidCount = currentMonthPayments.filter(p => p.status === "paid").length;
  const unpaidCount = currentMonthPayments.filter(p => p.status !== "paid").length;

  return NextResponse.json({ totalProperties, totalTenants, totalCollectedThisMonth, totalOutstanding, paidCount, unpaidCount, overduePayments, recentPayments, currentMonth, currentYear });
}
