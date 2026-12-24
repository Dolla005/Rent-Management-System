"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { ArrowLeft, Plus, MapPin, Users, Building2 } from "lucide-react";
import { formatCurrency, getStatusColor } from "@/lib/utils";

interface Tenant { id: string; name: string; unitNumber: string | null; monthlyRent: number; status: string; payments: Array<{ status: string }> }
interface Property { id: string; name: string; address: string; type: string; tenants: Tenant[] }

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/properties/${id}`).then(r => { if (!r.ok) { router.push("/properties"); return null; } return r.json(); }).then(d => { if (d) { setProperty(d); setLoading(false); } });
  }, [id, router]);

  if (loading) return <DashboardLayout><div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>;
  if (!property) return null;

  const activeRent = property.tenants.filter(t => t.status === "active").reduce((s, t) => s + t.monthlyRent, 0);

  return (
    <DashboardLayout>
      <Link href="/properties" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"><ArrowLeft className="w-4 h-4" />Back to properties</Link>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1"><Building2 className="w-5 h-5 text-blue-600 flex-shrink-0" /><h1 className="text-2xl font-bold text-slate-900 break-words">{property.name}</h1></div>
          <div className="flex items-center gap-1 text-slate-500 text-sm"><MapPin className="w-3.5 h-3.5" />{property.address}</div>
        </div>
        <Link href={`/tenants/new?propertyId=${property.id}`} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg transition-colors"><Plus className="w-4 h-4" />Add tenant</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
        {[{ label: "Active tenants", value: property.tenants.filter(t => t.status === "active").length }, { label: "Monthly rent total", value: formatCurrency(activeRent) }, { label: "Total tenants", value: property.tenants.length }].map(s => (
          <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4"><p className="text-sm text-slate-500">{s.label}</p><p className="text-2xl font-bold text-slate-900 mt-1">{s.value}</p></div>
        ))}
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2"><Users className="w-4 h-4 text-slate-400" /><h2 className="font-semibold text-slate-900">Tenants</h2></div>
        {property.tenants.length === 0 ? (
          <div className="p-12 text-center"><Users className="w-10 h-10 text-slate-200 mx-auto mb-3" /><p className="text-slate-500 text-sm mb-4">No tenants yet</p><Link href={`/tenants/new?propertyId=${property.id}`} className="inline-flex items-center gap-2 text-sm text-blue-600 font-medium"><Plus className="w-4 h-4" />Add first tenant</Link></div>
        ) : (
          <div className="divide-y divide-slate-100">
            {property.tenants.map(t => (
              <Link key={t.id} href={`/tenants/${t.id}`} className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-4 hover:bg-slate-50 transition-colors">
                <div className="min-w-0"><p className="font-medium text-slate-900 truncate">{t.name}</p><p className="text-sm text-slate-500">{t.unitNumber ? `Unit ${t.unitNumber} · ` : ""}{formatCurrency(t.monthlyRent)}/month</p></div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  {t.payments[0] && <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getStatusColor(t.payments[0].status)}`}>{t.payments[0].status}</span>}
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${t.status === "active" ? "text-green-700 bg-green-100" : "text-slate-600 bg-slate-100"}`}>{t.status}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
