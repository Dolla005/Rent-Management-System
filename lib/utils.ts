import { format, differenceInDays, isAfter } from "date-fns";

export function generateReceiptNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `RCP-${timestamp}-${random}`;
}

export function calculateLateFee(
  dueDate: Date, ruleType: string, ruleAmount: number,
  gracePeriodDays: number, monthlyRent: number
): number {
  const today = new Date();
  if (!isAfter(today, dueDate)) return 0;
  const daysLate = differenceInDays(today, dueDate);
  if (daysLate <= gracePeriodDays) return 0;
  const effectiveDaysLate = daysLate - gracePeriodDays;
  if (ruleType === "flat") return ruleAmount;
  if (ruleType === "percentage") {
    const weeksLate = Math.ceil(effectiveDaysLate / 7);
    return (ruleAmount / 100) * monthlyRent * weeksLate;
  }
  return 0;
}

type PaymentAmounts = { amount: number; lateFee: number; amountPaid?: number | null; status: string };

/** Money received so far. Old paid records have amountPaid = 0, so treat the full amount as paid. */
export function paidAmountOf(p: PaymentAmounts): number {
  if (p.amountPaid && p.amountPaid > 0) return p.amountPaid;
  return p.status === "paid" ? p.amount + p.lateFee : 0;
}

/** Money still owed on a payment record. */
export function balanceOf(p: PaymentAmounts): number {
  return Math.max(0, p.amount + p.lateFee - paidAmountOf(p));
}

/** Status from the total due and the total paid. Any unpaid balance stays pending or overdue. */
export function computePaymentStatus(dueDate: Date, totalDue: number, totalPaid: number): "paid" | "overdue" | "pending" {
  if (totalPaid >= totalDue - 0.01) return "paid";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  return due < today ? "overdue" : "pending";
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-KE", {
    style: "currency", currency: "KES", minimumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string): string {
  return format(new Date(date), "dd MMM yyyy");
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "paid": return "text-green-700 bg-green-100";
    case "overdue": return "text-red-700 bg-red-100";
    case "pending": return "text-yellow-700 bg-yellow-100";
    case "partial": return "text-blue-700 bg-blue-100";
    default: return "text-gray-700 bg-gray-100";
  }
}

export function getMonthName(month: string): string {
  const months: Record<string, string> = {
    "1": "January", "2": "February", "3": "March", "4": "April",
    "5": "May", "6": "June", "7": "July", "8": "August",
    "9": "September", "10": "October", "11": "November", "12": "December",
  };
  return months[month] || month;
}
