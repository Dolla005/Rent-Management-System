"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface Property { id: string; name: string }

function NewTenantPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [form, setForm] = useState({ name: "", email: "", phone: "", unitNumber: "", monthlyRent: "", leaseStart: "", leaseEnd: "", dueDay: "1", propertyId: searchParams.get("propertyId") || "", notes: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { fetch("/api/properties").then(r => r.json()).then(setProperties); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    const res = await fetch("/api/tenants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); setLoading(false); return; }
    router.push("/tenants");
  }

  return (
    <DashboardLayout>
      <div className="max-w-2xl">
        <Link href="/tenants" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"><ArrowLeft className="w-4 h-4" />Back to tenants</Link>
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Add Tenant</h1>
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">{error}</div>}
          {properties.length === 0 && <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm rounded-lg px-4 py-3 mb-5">You need to <Link href="/properties/new" className="underline font-medium">add a property</Link> first.</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Property *</label>
                <select required value={form.propertyId} onChange={e => setForm({ ...form, propertyId: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                  <option value="">Select a property</option>
                  {properties.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              {[{ label: "Full name *", key: "name", type: "text", placeholder: "Tenant full name" }, { label: "Unit number", key: "unitNumber", type: "text", placeholder: "e.g. 2A" }, { label: "Email", key: "email", type: "email", placeholder: "tenant@example.com" }, { label: "Phone (M-Pesa)", key: "phone", type: "tel", placeholder: "0712345678" }].map(f => (
                <div key={f.key}>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">{f.label}</label>
                  <input type={f.type} required={f.label.includes("*")} value={form[f.key as keyof typeof form]} onChange={e => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Monthly rent (KES) *</label>
                <input type="number" required min="1" value={form.monthlyRent} onChange={e => setForm({ ...form, monthlyRent: e.target.value })} placeholder="10000" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment due day</label>
                <select value={form.dueDay} onChange={e => setForm({ ...form, dueDay: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                  {Array.from({ length: 28 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}{d===1?"st":d===2?"nd":d===3?"rd":"th"} of every month</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Lease start *</label>
                <input type="date" required value={form.leaseStart} onChange={e => setForm({ ...form, leaseStart: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Lease end (optional)</label>
                <input type="date" value={form.leaseEnd} onChange={e => setForm({ ...form, leaseEnd: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Any notes..." className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <Link href="/tenants" className="flex-1 text-center border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm py-2.5 rounded-lg transition-colors">Cancel</Link>
              <button type="submit" disabled={loading || properties.length === 0} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm">{loading ? "Saving..." : "Add tenant"}</button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function NewTenantPageWrapper() {
  return (
    <Suspense fallback={<DashboardLayout><div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>}>
      <NewTenantPage />
    </Suspense>
  );
}
