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
