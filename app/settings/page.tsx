"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import { Settings, Save, Smartphone, Banknote } from "lucide-react";

export default function SettingsPage() {
  const sessionResult = useSession();
  const session = sessionResult?.data;
  const [rule, setRule] = useState({ type: "flat", amount: "0", gracePeriodDays: "5" });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [c2bMsg, setC2bMsg] = useState("");
  const [pesapalMsg, setPesapalMsg] = useState("");

  useEffect(() => { fetch("/api/late-fee-rule").then(r => r.json()).then(d => { if (d) setRule({ type: d.type, amount: String(d.amount), gracePeriodDays: String(d.gracePeriodDays) }); }); }, []);

  async function saveFeeRule(e: React.FormEvent) {
    e.preventDefault(); setLoading(true);
    await fetch("/api/late-fee-rule", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rule) });
    setLoading(false); setSaved(true); setTimeout(() => setSaved(false), 3000);
  }

  async function registerMpesaC2b() {
    setC2bMsg(""); const r = await fetch("/api/mpesa/register-c2b", { method: "POST" }); const d = await r.json();
    setC2bMsg(r.ok ? "C2B URLs registered. Tenants can now pay via Pay Bill and payments auto-record." : d.error || "Failed");
  }
  async function registerPesapalIpn() {
    setPesapalMsg(""); const r = await fetch("/api/pesapal/register-ipn", { method: "POST" }); const d = await r.json();
    setPesapalMsg(r.ok ? (d.message || "IPN registered. Add PESAPAL_IPN_ID to .env and restart.") : d.error || "Failed");
  }

  return (
    <DashboardLayout>
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-1"><Settings className="w-5 h-5 text-slate-400" /><h1 className="text-2xl font-bold text-slate-900">Settings</h1></div>
        <p className="text-slate-500">Manage your account and late fee rules</p>
      </div>
      <div className="max-w-2xl space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-semibold text-slate-900 mb-4">Account</h2>
          <div className="space-y-3 text-sm">
            {[{ label: "Name", value: session?.user?.name }, { label: "Email", value: session?.user?.email }, { label: "Business name", value: (session?.user as { businessName?: string })?.businessName || "—" }].map(row => (
              <div key={row.label} className="flex justify-between py-2 border-b border-slate-100 last:border-0"><span className="text-slate-500">{row.label}</span><span className="font-medium text-slate-900">{row.value}</span></div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Late Fee Rules</h2>
          <p className="text-sm text-slate-500 mb-5">Applied automatically when calculating overdue payments.</p>
          {saved && <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3 mb-5">Rules saved successfully.</div>}
          <form onSubmit={saveFeeRule} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Fee type</label>
              <select value={rule.type} onChange={e => setRule({ ...rule, type: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white">
                <option value="flat">Flat fee (fixed amount)</option>
                <option value="percentage">Percentage of rent (per week late)</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">{rule.type === "flat" ? "Fee amount (KES)" : "Percentage (%)"}</label><input type="number" min="0" step={rule.type === "percentage" ? "0.1" : "1"} value={rule.amount} onChange={e => setRule({ ...rule, amount: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
              <div><label className="block text-sm font-medium text-slate-700 mb-1.5">Grace period (days)</label><input type="number" min="0" max="30" value={rule.gracePeriodDays} onChange={e => setRule({ ...rule, gracePeriodDays: e.target.value })} className="w-full px-4 py-2.5 rounded-lg border border-slate-300 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" /></div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-700">
              {rule.type === "flat" ? <>Flat fee of <strong>KES {rule.amount}</strong> after <strong>{rule.gracePeriodDays} days</strong> grace.</> : <>Fee of <strong>{rule.amount}%</strong> of rent per week late, after <strong>{rule.gracePeriodDays}-day</strong> grace.</>}
            </div>
            <button type="submit" disabled={loading} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 px-6 rounded-lg text-sm"><Save className="w-4 h-4" />{loading ? "Saving..." : "Save rules"}</button>
          </form>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6">
          <h2 className="font-semibold text-slate-900 mb-1">Payment Integrations</h2>
          <p className="text-sm text-slate-500 mb-5">Setup auto-recording for M-Pesa Pay Bill and Pesapal (M-Pesa, card, bank).</p>
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2"><Smartphone className="w-4 h-4 text-green-600" /><span className="font-medium text-slate-900">M-Pesa Pay Bill</span></div>
              <p className="text-xs text-slate-500 mb-2">Register callback URLs once. When tenants pay via Pay Bill, payment is auto-recorded.</p>
              <button onClick={registerMpesaC2b} className="text-sm bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded">Register C2B URLs</button>
              {c2bMsg && <p className="text-xs mt-2 text-slate-600">{c2bMsg}</p>}
            </div>
            <div className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2"><Banknote className="w-4 h-4 text-blue-600" /><span className="font-medium text-slate-900">Pesapal</span></div>
              <p className="text-xs text-slate-500 mb-2">Register IPN URL once, then add PESAPAL_IPN_ID to .env.</p>
              <button onClick={registerPesapalIpn} className="text-sm bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded">Register IPN URL</button>
              {pesapalMsg && <p className="text-xs mt-2 text-slate-600">{pesapalMsg}</p>}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
