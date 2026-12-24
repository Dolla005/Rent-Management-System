"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Select from "@/components/Select";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NewPropertyPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", address: "", type: "apartment" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const res = await fetch("/api/properties", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
      router.push("/properties");
    } catch {
      setError("Could not save the property. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const propertyTypes = ["apartment", "house", "commercial", "land", "other"].map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }));

  return (
    <DashboardLayout>
      <div className="max-w-lg">
        <Link href="/properties" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"><ArrowLeft className="w-4 h-4" />Back to properties</Link>
        <h1 className="text-2xl font-bold text-slate-900 mb-6">Add Property</h1>
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
          {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Property name *</label>
              <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Lekki Phase 1 Flats" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Address *</label>
              <textarea required rows={2} value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Full address" className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Property type</label>
              <Select value={form.type} onChange={type => setForm({ ...form, type })} options={propertyTypes} />
            </div>
            <div className="flex gap-3 pt-2">
              <Link href="/properties" className="flex-1 text-center border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium text-sm py-2.5 rounded-lg transition-colors">Cancel</Link>
              <button type="submit" disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm">{loading ? "Saving..." : "Add property"}</button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
