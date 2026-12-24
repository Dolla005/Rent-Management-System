"use client";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { FileText } from "lucide-react";
import { formatCurrency, formatDate, getMonthName, paidAmountOf } from "@/lib/utils";

interface Payment { id: string; amount: number; amountPaid: number; lateFee: number; status: string; paidDate: string; receiptNumber: string; paymentMethod: string | null; month: string; year: number; tenant: { name: string; unitNumber: string | null; property: { name: string } } }

export default function ReceiptsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/payments").then(r => r.json()).then(d => { setPayments(Array.isArray(d) ? d.filter((p: Payment) => p.receiptNumber) : []); setLoading(false); });
  }, []);

  return (
    <DashboardLayout>
      <div className="mb-8"><h1 className="text-2xl font-bold text-slate-900">Receipts</h1><p className="text-slate-500 mt-1">{payments.length} receipt{payments.length !== 1 ? "s" : ""} issued</p></div>
      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        : payments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center"><FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" /><h3 className="font-semibold text-slate-700 mb-2">No receipts yet</h3><p className="text-slate-500 text-sm">Receipts are generated automatically when you log a paid payment.</p></div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="divide-y divide-slate-100">
              {payments.map(p => (
                <Link key={p.id} href={`/receipts/${p.id}`} className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0"><FileText className="w-4 h-4 text-blue-600" /></div>
                    <div className="min-w-0"><p className="font-medium text-slate-900 text-sm truncate">{p.receiptNumber}</p><p className="text-xs text-slate-500 truncate">{p.tenant.name} · {p.tenant.property.name}{p.tenant.unitNumber ? ` Unit ${p.tenant.unitNumber}` : ""}</p></div>
                  </div>
                  <div className="flex items-center gap-3 sm:gap-6 flex-shrink-0">
                    <div className="text-right hidden sm:block"><p className="text-sm font-semibold text-slate-900">{formatCurrency(paidAmountOf(p))}</p><p className="text-xs text-slate-500">{getMonthName(p.month)} {p.year}{p.status !== "paid" ? " · partial" : ""}</p></div>
                    <div className="text-right hidden sm:block"><p className="text-xs text-slate-500">{formatDate(p.paidDate)}</p><p className="text-xs text-slate-400 capitalize">{p.paymentMethod || "—"}</p></div>
                    <span className="text-xs text-blue-600 font-medium whitespace-nowrap">View →</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
    </DashboardLayout>
  );
}
