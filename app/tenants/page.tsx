"use client";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { Users, Plus, Phone, Mail, Building2 } from "lucide-react";
import { formatCurrency, getStatusColor } from "@/lib/utils";

interface Tenant { id: string; name: string; email: string | null; phone: string | null; unitNumber: string | null; monthlyRent: number; status: string; property: { id: string; name: string }; payments: Array<{ status: string }> }

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    setLoading(true);
    const url = filter !== "all" ? `/api/tenants?status=${filter}` : "/api/tenants";
    fetch(url).then(r => r.json()).then(d => { setTenants(Array.isArray(d) ? d : []); setLoading(false); });
  }, [filter]);

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div><h1 className="text-2xl font-bold text-slate-900">Tenants</h1><p className="text-slate-500 mt-1">{tenants.length} tenant{tenants.length !== 1 ? "s" : ""}</p></div>
        <Link href="/tenants/new" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"><Plus className="w-4 h-4" />Add tenant</Link>
      </div>
      <div className="flex flex-wrap gap-2 mb-6">
        {["all", "active", "inactive"].map(f => (
          <button key={f} onClick={() => { setFilter(f); setLoading(true); }} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${filter === f ? "bg-blue-600 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
        ))}
      </div>
      {loading ? <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>
        : tenants.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="font-semibold text-slate-700 mb-2">No tenants found</h3>
            {filter === "all" && <Link href="/tenants/new" className="inline-flex items-center gap-2 bg-blue-600 text-white font-medium text-sm px-5 py-2.5 rounded-lg mt-4"><Plus className="w-4 h-4" />Add tenant</Link>}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="divide-y divide-slate-100">
              {tenants.map(t => (
                <Link key={t.id} href={`/tenants/${t.id}`} className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0"><span className="text-blue-700 font-semibold text-sm">{t.name.charAt(0).toUpperCase()}</span></div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{t.name}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        <div className="flex items-center gap-1 text-xs text-slate-500"><Building2 className="w-3 h-3" />{t.property.name}{t.unitNumber ? ` · Unit ${t.unitNumber}` : ""}</div>
                        {t.email && <div className="flex items-center gap-1 text-xs text-slate-500 hidden sm:flex"><Mail className="w-3 h-3" />{t.email}</div>}
                        {t.phone && <div className="flex items-center gap-1 text-xs text-slate-500 hidden md:flex"><Phone className="w-3 h-3" />{t.phone}</div>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                    <div className="text-right hidden sm:block"><p className="text-sm font-semibold text-slate-900">{formatCurrency(t.monthlyRent)}</p><p className="text-xs text-slate-500">per month</p></div>
                    {t.payments[0] && <span className={`text-xs px-2.5 py-1 rounded-full font-medium hidden md:inline ${getStatusColor(t.payments[0].status)}`}>{t.payments[0].status}</span>}
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${t.status === "active" ? "text-green-700 bg-green-100" : "text-slate-600 bg-slate-100"}`}>{t.status}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
    </DashboardLayout>
  );
}
