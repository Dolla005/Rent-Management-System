"use client";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import Select from "@/components/Select";
import Link from "next/link";
import { CreditCard, Plus, Receipt, Filter } from "lucide-react";
import { formatCurrency, formatDate, getStatusColor, getMonthName, paidAmountOf, balanceOf } from "@/lib/utils";

interface Payment { id: string; amount: number; amountPaid: number; lateFee: number; dueDate: string; paidDate: string | null; status: string; paymentMethod: string | null; receiptNumber: string | null; month: string; year: number; tenant: { id: string; name: string; unitNumber: string | null; property: { id: string; name: string } } }

const MONTHS = [{ value: "", label: "All months" }, ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: getMonthName(String(i + 1)) }))];

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) });

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filters.status) params.set("status", filters.status);
    if (filters.month) params.set("month", filters.month);
    if (filters.year) params.set("year", filters.year);
    fetch(`/api/payments?${params}`).then(r => r.json()).then(d => { setPayments(Array.isArray(d) ? d : []); setLoading(false); });
  }, [filters]);

  const totalAmount = payments.reduce((s, p) => s + paidAmountOf(p), 0);
  const isPartial = (p: Payment) => paidAmountOf(p) > 0 && p.status !== "paid";

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div><h1 className="text-2xl font-bold text-slate-900">Payments</h1><p className="text-slate-500 mt-1">{payments.length} record{payments.length !== 1 ? "s" : ""}{filters.status === "paid" ? ` · ${formatCurrency(totalAmount)} collected` : ""}</p></div>
        <Link href="/payments/new" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"><Plus className="w-4 h-4" />Log payment</Link>
      </div>
      <div className="flex flex-wrap gap-3 mb-6 bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-center gap-2"><Filter className="w-4 h-4 text-slate-400" /><span className="text-sm font-medium text-slate-600">Filter:</span></div>
        <Select size="sm" className="w-auto min-w-[130px]" value={filters.status} onChange={status => setFilters({ ...filters, status })} options={[{ value: "", label: "All statuses" }, { value: "paid", label: "Paid" }, { value: "pending", label: "Pending" }, { value: "overdue", label: "Overdue" }]} />
        <Select size="sm" className="w-auto min-w-[130px]" value={filters.month} onChange={month => setFilters({ ...filters, month })} options={MONTHS} />
        <input type="number" value={filters.year} onChange={e => setFilters({ ...filters, year: e.target.value })} placeholder="Year" className="w-24 px-3 py-1.5 rounded-lg border border-slate-200 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500" />
      </div>
      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        : payments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <CreditCard className="w-12 h-12 text-slate-300 mx-auto mb-4" /><h3 className="font-semibold text-slate-700 mb-2">No payments found</h3>
            <Link href="/payments/new" className="inline-flex items-center gap-2 bg-blue-600 text-white font-medium text-sm px-5 py-2.5 rounded-lg mt-4"><Plus className="w-4 h-4" />Log payment</Link>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="divide-y divide-slate-100">
              {payments.map(p => (
                <div key={p.id} className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className={`w-2 h-2 rounded-full flex-shrink-0 ${p.status === "paid" ? "bg-green-500" : p.status === "overdue" ? "bg-red-500" : "bg-yellow-500"}`} />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 text-sm truncate"><Link href={`/tenants/${p.tenant.id}`} className="hover:text-blue-600">{p.tenant.name}</Link></p>
                      <p className="text-xs text-slate-500 truncate">{p.tenant.property.name}{p.tenant.unitNumber ? ` · Unit ${p.tenant.unitNumber}` : ""} · {getMonthName(p.month)} {p.year}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                    <div className="text-right"><p className="text-sm font-semibold text-slate-900">{formatCurrency(p.amount + p.lateFee)}</p><p className="text-xs text-slate-500">{isPartial(p) ? `${formatCurrency(paidAmountOf(p))} paid · ${formatCurrency(balanceOf(p))} left` : p.paidDate ? `Paid ${formatDate(p.paidDate)}` : `Due ${formatDate(p.dueDate)}`}</p></div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getStatusColor(p.status)}`}>{p.status}</span>
                    {p.receiptNumber && <Link href={`/receipts/${p.id}`} aria-label="View receipt"><Receipt className="w-4 h-4 text-slate-400 hover:text-blue-600 transition-colors" /></Link>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
    </DashboardLayout>
  );
}
