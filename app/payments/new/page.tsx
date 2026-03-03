"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getMonthName } from "@/lib/utils";

interface Tenant { id: string; name: string; monthlyRent: number; dueDay: number; property: { name: string } }

function NewPaymentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const now = new Date();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [form, setForm] = useState({ tenantId: searchParams.get("tenantId") || "", amount: "", dueDate: "", paidDate: now.toISOString().split("T")[0], paymentMethod: "cash", lateFee: "0", notes: "", month: String(now.getMonth() + 1), year: String(now.getFullYear()), isPaid: true });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/tenants?status=active").then(r => r.json()).then(d => {
      setTenants(d);
      const pre = d.find((t: Tenant) => t.id === form.tenantId);
      if (pre) { setSelectedTenant(pre); autofill(pre, form.month, form.year); }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function autofill(tenant: Tenant, month: string, year: string) {
    const dd = new Date(parseInt(year), parseInt(month) - 1, tenant.dueDay);
    setForm(p => ({ ...p, tenantId: tenant.id, amount: String(tenant.monthlyRent), dueDate: dd.toISOString().split("T")[0] }));
  }

  function handleTenantChange(tenantId: string) {
    const t = tenants.find(x => x.id === tenantId) || null;
    setSelectedTenant(t);
    if (t) autofill(t, form.month, form.year);
    else setForm(p => ({ ...p, tenantId, amount: "", dueDate: "" }));
  }

  function handleMonthYear(month: string, year: string) {
    setForm(p => ({ ...p, month, year }));
    if (selectedTenant) { const dd = new Date(parseInt(year), parseInt(month) - 1, selectedTenant.dueDay); setForm(p => ({ ...p, month, year, dueDate: dd.toISOString().split("T")[0] })); }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    const res = await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, paidDate: form.isPaid ? form.paidDate : null, paymentMethod: form.isPaid ? form.paymentMethod : null }) });
    if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); setLoading(false); return; }
    const payment = await res.json();
    if (payment.receiptNumber) router.push(`/receipts/${payment.id}`);
    else router.push("/payments");
  }

  const months = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: getMonthName(String(i + 1)) }));

  return (
    <DashboardLayout>
      <div className="max-w-2xl">
        <Link href="/payments" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"><ArrowLeft className="w-4 h-4" />Back to payments</Link>
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Log Payment</h1>
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Tenant *</label>
              <select required value={form.tenantId} onChange={e => handleTenantChange(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                <option value="">Select a tenant</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name} — {t.property.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Month</label>
                <select value={form.month} onChange={e => handleMonthYear(e.target.value, form.year)} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                  {months.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Year</label>
                <input type="number" value={form.year} onChange={e => handleMonthYear(form.month, e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Amount (KES) *</label><input type="number" required min="1" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Late fee (KES)</label><input type="number" min="0" value={form.lateFee} onChange={e => setForm({ ...form, lateFee: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Due date *</label><input type="date" required value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setForm({ ...form, isPaid: !form.isPaid })} className={`relative inline-flex h-6 w-11 rounded-full transition-colors ${form.isPaid ? "bg-blue-600" : "bg-slate-200"}`}>
                <span className={`inline-block w-4 h-4 bg-white rounded-full shadow transition-transform mt-1 ${form.isPaid ? "translate-x-6" : "translate-x-1"}`} />
              </button>
              <span className="text-sm font-medium text-slate-700">Mark as paid</span>
            </div>
            {form.isPaid && (
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Date paid</label><input type="date" value={form.paidDate} onChange={e => setForm({ ...form, paidDate: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment method</label>
                  <select value={form.paymentMethod} onChange={e => setForm({ ...form, paymentMethod: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                    {["cash", "bank transfer", "M-Pesa", "cheque", "other"].map(m => <option key={m} value={m}>{m.charAt(0).toUpperCase() + m.slice(1)}</option>)}
                  </select>
                </div>
              </div>
            )}
            <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label><textarea rows={2} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Notes..." className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none" /></div>
            <div className="flex gap-3 pt-2">
              <Link href="/payments" className="flex-1 text-center border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm py-2.5 rounded-lg">Cancel</Link>
              <button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm">{loading ? "Saving..." : form.isPaid ? "Save & generate receipt" : "Save as pending"}</button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}

export default function NewPaymentPageWrapper() {
  return (
    <Suspense fallback={<DashboardLayout><div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>}>
      <NewPaymentPage />
    </Suspense>
  );
}
