import { prisma } from "@/lib/prisma";

/**
 * Marks any unpaid (pending) payment with due date in the past as overdue.
 * Does not touch paid payments — once paid, status stays "paid".
 */
async function markOverduePayments(landlordId: string): Promise<void> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  await prisma.payment.updateMany({
    where: {
      landlordId,
      status: "pending",
      dueDate: { lt: today },
    },
    data: { status: "overdue" },
  });
}

/**
 * Ensures each active tenant has a payment record for the current month.
 * Creates missing payments with status "pending" or "overdue" (if due date passed).
 * Also updates existing "pending" payments to "overdue" when due date has passed.
 */
export async function ensureCurrentMonthPayments(landlordId: string): Promise<void> {
  const now = new Date();
  const currentMonth = (now.getMonth() + 1).toString();
  const currentYear = now.getFullYear();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  today.setHours(0, 0, 0, 0);

  // First: mark any pending payment (any month) past due as overdue
  await markOverduePayments(landlordId);

  // Remove duplicate unpaid payments when a paid one exists for same tenant+month+year
  const allPayments = await prisma.payment.findMany({
    where: { landlordId },
    select: { id: true, tenantId: true, month: true, year: true, status: true },
  });
  const byKey = new Map<string, typeof allPayments>();
  for (const p of allPayments) {
    const key = `${p.tenantId}:${p.month}:${p.year}`;
    const arr = byKey.get(key) ?? [];
    arr.push(p);
    byKey.set(key, arr);
  }
  for (const [, group] of byKey) {
    if (group.length <= 1) continue;
    const hasPaid = group.some(p => p.status === "paid");
    if (hasPaid) {
      const toDelete = group.filter(p => p.status !== "paid").map(p => p.id);
      if (toDelete.length) await prisma.payment.deleteMany({ where: { id: { in: toDelete } } });
    }
  }

  const activeTenants = await prisma.tenant.findMany({
    where: { landlordId, status: "active" },
    select: { id: true, monthlyRent: true, dueDay: true, landlordId: true },
  });

  for (const tenant of activeTenants) {
    const dueDate = new Date(currentYear, now.getMonth(), tenant.dueDay);
    const isOverdue = dueDate < today;

    const existing = await prisma.payment.findFirst({
      where: {
        tenantId: tenant.id,
        landlordId,
        month: currentMonth,
        year: currentYear,
      },
    });

    if (!existing) {
      await prisma.payment.create({
        data: {
          tenantId: tenant.id,
          landlordId,
          amount: tenant.monthlyRent,
          dueDate,
          status: isOverdue ? "overdue" : "pending",
          month: currentMonth,
          year: currentYear,
        },
      });
    } else if (existing.status === "pending" && isOverdue) {
      await prisma.payment.update({
        where: { id: existing.id },
        data: { status: "overdue" },
      });
    }
  }
}
