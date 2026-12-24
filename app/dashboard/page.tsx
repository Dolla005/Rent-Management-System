"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { formatCurrency, formatDate, getStatusColor, getMonthName, paidAmountOf, balanceOf } from "@/lib/utils";
import { Building2, Users, TrendingUp, AlertTriangle, CheckCircle, Clock, ArrowUpRight } from "lucide-react";
import Link from "next/link";

interface DashboardData {
  totalProperties: number; totalTenants: number; totalCollectedThisMonth: number;
  totalOutstanding: number; paidCount: number; unpaidCount: number;
  overduePayments: Array<{ id: string; amount: number; amountPaid: number; lateFee: number; status: string; dueDate: string; tenant: { name: string; unitNumber: string | null; property: { name: string } } }>;
  recentPayments: Array<{ id: string; amount: number; amountPaid: number; lateFee: number; paidDate: string; status: string; tenant: { name: string; property: { name: string } } }>;
  currentMonth: string; currentYear: number;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/dashboard").then(r => r.json()).then(d => { setData(d); setLoading(false); }); }, []);

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>;
  if (!data) return null;

  const stats = [
    { label: "Properties", value: data.totalProperties, icon: Building2, color: "text-blue-600", bg: "bg-blue-50", href: "/properties" },
    { label: "Active Tenants", value: data.totalTenants, icon: Users, color: "text-purple-600", bg: "bg-purple-50", href: "/tenants" },
    { label: `Collected — ${getMonthName(data.currentMonth)}`, value: formatCurrency(data.totalCollectedThisMonth), icon: TrendingUp, color: "text-green-600", bg: "bg-green-50", href: "/payments" },
    { label: "Outstanding", value: formatCurrency(data.totalOutstanding), icon: AlertTriangle, color: "text-orange-600", bg: "bg-orange-50", href: "/payments" },
  ];

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">{getMonthName(data.currentMonth)} {data.currentYear} overview</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map(({ label, value, icon: Icon, color, bg, href }) => (
          <Link key={label} href={href} className="bg-white rounded-2xl border border-slate-200 p-5 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center`}><Icon className={`w-5 h-5 ${color}`} /></div>
              <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500 transition-colors" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-sm text-slate-500 mt-0.5">{label}</p>
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-900 mb-4">This Month&apos;s Payments</h2>
          <div className="flex gap-4">
            <div className="flex-1 bg-green-50 rounded-xl p-4 text-center"><CheckCircle className="w-6 h-6 text-green-600 mx-auto mb-2" /><p className="text-2xl font-bold text-green-700">{data.paidCount}</p><p className="text-sm text-green-600">Paid</p></div>
            <div className="flex-1 bg-orange-50 rounded-xl p-4 text-center"><Clock className="w-6 h-6 text-orange-600 mx-auto mb-2" /><p className="text-2xl font-bold text-orange-700">{data.unpaidCount}</p><p className="text-sm text-orange-600">Pending / Overdue</p></div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4"><h2 className="font-semibold text-slate-900">Recent Payments</h2><Link href="/payments" className="text-sm text-blue-600">View all</Link></div>
          {data.recentPayments.length === 0 ? <p className="text-slate-400 text-sm text-center py-6">No payments yet</p> : (
            <div className="space-y-3">{data.recentPayments.map(p => (
              <div key={p.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0"><p className="text-sm font-medium text-slate-900 truncate">{p.tenant.name}</p><p className="text-xs text-slate-500 truncate">{p.tenant.property.name}</p></div>
                <div className="text-right flex-shrink-0"><p className="text-sm font-semibold text-green-700">{formatCurrency(paidAmountOf(p))}</p><p className="text-xs text-slate-500">{formatDate(p.paidDate)}</p></div>
              </div>
            ))}</div>
          )}
        </div>
      </div>
      {data.overduePayments.length > 0 && (
        <div className="bg-white rounded-2xl border border-red-200 p-6">
          <div className="flex items-center gap-2 mb-4"><AlertTriangle className="w-5 h-5 text-red-500" /><h2 className="font-semibold text-red-700">Overdue Payments</h2></div>
                      <div className="space-y-3">{data.overduePayments.map(p => (
              <div key={p.id} className="flex items-center justify-between gap-3 py-2 border-b border-red-50 last:border-0">
                <div className="min-w-0"><p className="text-sm font-medium text-slate-900 truncate">{p.tenant.name}</p><p className="text-xs text-slate-500 truncate">{p.tenant.property.name}{p.tenant.unitNumber ? ` · Unit ${p.tenant.unitNumber}` : ""}</p></div>
                <div className="text-right flex-shrink-0"><p className="text-sm font-semibold text-red-700">{formatCurrency(balanceOf(p))}</p><p className="text-xs text-red-400">{paidAmountOf(p) > 0 ? `${formatCurrency(paidAmountOf(p))} paid · ` : ""}Due {formatDate(p.dueDate)}</p></div>
            </div>
          ))}</div>
        </div>
      )}
      {data.totalProperties === 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-8 text-center mt-6">
          <Building2 className="w-10 h-10 text-blue-400 mx-auto mb-3" />
          <h3 className="font-semibold text-blue-900 mb-2">Add your first property</h3>
          <p className="text-blue-700 text-sm mb-4">Start by adding a property, then add tenants and track payments.</p>
          <Link href="/properties/new" className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-6 py-2.5 rounded-lg transition-colors">Add property</Link>
        </div>
      )}
    </DashboardLayout>
  );
}
