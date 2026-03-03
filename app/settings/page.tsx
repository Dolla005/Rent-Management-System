"use client";
export const dynamic = "force-dynamic";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import DashboardLayout from "@/components/DashboardLayout";
import { Settings, Save, Smartphone, Banknote, CheckCircle2, XCircle } from "lucide-react";

type PaymentConfig = {
  mpesaShortcode: string | null;
  mpesaConfigured: boolean;
  mpesaMissing: string[];
  pesapalConfigured: boolean;
  pesapalHasKeys: boolean;
  pesapalNeedsIpnId: boolean;
};

export default function SettingsPage() {
  const sessionResult = useSession();
  const session = sessionResult?.data;
  const [rule, setRule] = useState({ type: "flat", amount: "0", gracePeriodDays: "5" });
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [c2bMsg, setC2bMsg] = useState("");
  const [pesapalMsg, setPesapalMsg] = useState("");
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [c2bLoading, setC2bLoading] = useState(false);
  const [pesapalLoading, setPesapalLoading] = useState(false);

  useEffect(() => { fetch("/api/late-fee-rule").then(r => r.json()).then(d => { if (d) setRule({ type: d.type, amount: String(d.amount), gracePeriodDays: String(d.gracePeriodDays) }); }); }, []);
  useEffect(() => {
    fetch("/api/payment-config").then(r => {
      if (r.ok) return r.json().then(d => setPaymentConfig(d));
    });
  }, []);

  async function saveFeeRule(e: React.FormEvent) {
    e.preventDefault(); setLoading(true);
    await fetch("/api/late-fee-rule", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(rule) });
    setLoading(false); setSaved(true); setTimeout(() => setSaved(false), 3000);
  }

  async function registerMpesaC2b() {
    setC2bMsg(""); setC2bLoading(true);
    const r = await fetch("/api/mpesa/register-c2b", { method: "POST" }); const d = await r.json();
    setC2bLoading(false);
    setC2bMsg(r.ok ? "C2B URLs registered. Tenants can now pay via Pay Bill and payments auto-record." : (d.error || "Failed") + (d.hint ? ` — ${d.hint}` : ""));
    fetch("/api/payment-config").then(r => r.json()).then(d => setPaymentConfig(d));
  }
  async function registerPesapalIpn() {
    setPesapalMsg(""); setPesapalLoading(true);
    const r = await fetch("/api/pesapal/register-ipn", { method: "POST" }); const d = await r.json();
    setPesapalLoading(false);
    setPesapalMsg(r.ok ? (d.message || "IPN registered. Add PESAPAL_IPN_ID to your env vars and redeploy.") : (d.error || "Failed") + (d.hint ? ` — ${d.hint}` : ""));
    fetch("/api/payment-config").then(r => r.json()).then(d => setPaymentConfig(d));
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
          <p className="text-sm text-slate-500 mb-4">Setup auto-recording for M-Pesa Pay Bill and Pesapal (M-Pesa, card, bank).</p>
          {(!paymentConfig?.mpesaConfigured || !paymentConfig?.pesapalConfigured) && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-5">
              <p className="text-sm font-medium text-amber-900 mb-2">How to enable automatic payment recording</p>
              <ol className="text-xs text-amber-800 space-y-1 list-decimal list-inside">
                <li>Get API keys from <a href="https://developer.safaricom.co.ke" target="_blank" rel="noopener noreferrer" className="underline">developer.safaricom.co.ke</a> (M-Pesa) or <a href="https://www.pesapal.com" target="_blank" rel="noopener noreferrer" className="underline">pesapal.com</a> (Pesapal)</li>
                <li>Go to <strong>Vercel → your project → Settings → Environment Variables</strong></li>
                <li>Add the variables (see VERCEL_ENV_CHECKLIST.md). For M-Pesa: MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, NEXTAUTH_URL</li>
                <li><strong>Redeploy</strong> from the Deployments tab</li>
                <li>Return here and click the button below to register</li>
              </ol>
            </div>
          )}
          <div className="space-y-4">
            <div className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2"><Smartphone className="w-4 h-4 text-green-600" /><span className="font-medium text-slate-900">M-Pesa Pay Bill</span></div>
                {paymentConfig && (
                  paymentConfig.mpesaConfigured ? (
                    <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded"><CheckCircle2 className="w-3.5 h-3.5" /> Configured</span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded"><XCircle className="w-3.5 h-3.5" /> Add env vars</span>
                  )
                )}
              </div>
              {paymentConfig?.mpesaMissing?.length ? (
                <p className="text-xs text-slate-500 mb-2">Missing: {paymentConfig.mpesaMissing.join(", ")}. Add to .env and Vercel env vars.</p>
              ) : (
                <p className="text-xs text-slate-500 mb-2">Register callback URLs once. Tenants pay via Pay Bill using <strong>tenant ID</strong> as account ref.</p>
              )}
              {paymentConfig?.mpesaShortcode && <p className="text-xs text-slate-600 mb-2">Pay Bill: <code className="bg-slate-100 px-1 rounded">{paymentConfig.mpesaShortcode}</code></p>}
              <button onClick={registerMpesaC2b} disabled={c2bLoading} className="text-sm bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white px-3 py-1.5 rounded">{c2bLoading ? "Registering…" : "Register C2B URLs"}</button>
              {c2bMsg && <p className="text-xs mt-2 text-slate-600">{c2bMsg}</p>}
            </div>
            <div className="border border-slate-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2"><Banknote className="w-4 h-4 text-blue-600" /><span className="font-medium text-slate-900">Pesapal</span></div>
                {paymentConfig && (
                  paymentConfig.pesapalConfigured ? (
                    <span className="flex items-center gap-1 text-xs text-green-700 bg-green-50 px-2 py-0.5 rounded"><CheckCircle2 className="w-3.5 h-3.5" /> Configured</span>
                  ) : paymentConfig.pesapalNeedsIpnId ? (
                    <span className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Register IPN → add ID</span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded"><XCircle className="w-3.5 h-3.5" /> Add credentials</span>
                  )
                )}
              </div>
              <p className="text-xs text-slate-500 mb-2">1) Add PESAPAL_CONSUMER_KEY & PESAPAL_CONSUMER_SECRET. 2) Register IPN below. 3) Add PESAPAL_IPN_ID and redeploy.</p>
              <button onClick={registerPesapalIpn} disabled={pesapalLoading} className="text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white px-3 py-1.5 rounded">{pesapalLoading ? "Registering…" : "Register IPN URL"}</button>
              {pesapalMsg && <p className="text-xs mt-2 text-slate-600">{pesapalMsg}</p>}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
