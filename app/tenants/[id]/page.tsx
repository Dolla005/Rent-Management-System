"use client";
import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Select from "@/components/Select";
import Link from "next/link";
import { ArrowLeft, Phone, Mail, Building2, Calendar, CreditCard, Plus, Receipt, Pencil, Check, X, Smartphone, Loader2, CheckCircle2, XCircle, Banknote, Copy } from "lucide-react";
import { formatCurrency, formatDate, getStatusColor, getMonthName, paidAmountOf, balanceOf } from "@/lib/utils";

interface Payment { id: string; amount: number; amountPaid: number; lateFee: number; dueDate: string; paidDate: string | null; status: string; paymentMethod: string | null; receiptNumber: string | null; month: string; year: number }
interface Tenant { id: string; name: string; email: string | null; phone: string | null; unitNumber: string | null; monthlyRent: number; leaseStart: string; leaseEnd: string | null; dueDay: number; status: string; notes: string | null; property: { id: string; name: string; address: string }; payments: Payment[] }

type StkState = "idle" | "sending" | "waiting" | "success" | "failed";

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [editStatus, setEditStatus] = useState(false);
  const [newStatus, setNewStatus] = useState("");

  // STK Push state
  const [stkState, setStkState] = useState<StkState>("idle");
  const [stkMessage, setStkMessage] = useState("");
  const [stkPaymentId, setStkPaymentId] = useState<string | null>(null);
  const [stkPhone, setStkPhone] = useState("");
  const [pesapalLoading, setPesapalLoading] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<{ mpesaShortcode: string | null; pesapalEnabled: boolean }>({ mpesaShortcode: null, pesapalEnabled: false });

  const fetchTenant = useCallback(() => {
    fetch(`/api/tenants/${id}`).then(r => { if (!r.ok) { router.push("/tenants"); return null; } return r.json(); }).then(d => { if (d) { setTenant(d); setNewStatus(d.status); setLoading(false); } });
  }, [id, router]);

  useEffect(() => { fetchTenant(); }, [fetchTenant]);
  useEffect(() => { fetch("/api/payment-config").then(r => r.json()).then(d => setPaymentConfig({ mpesaShortcode: d.mpesaShortcode, pesapalEnabled: d.pesapalEnabled })); }, []);

  // Poll for payment confirmation after STK push
  useEffect(() => {
    if (stkState !== "waiting" || !stkPaymentId) return;
    const interval = setInterval(async () => {
      const res = await fetch(`/api/mpesa/status?paymentId=${stkPaymentId}`);
      const data = await res.json();
      if (data.status === "paid") {
        setStkState("success");
        setStkMessage(`Payment of ${formatCurrency(data.amountPaid > 0 ? data.amountPaid : data.amount + data.lateFee)} confirmed via M-Pesa!`);
        clearInterval(interval);
        fetchTenant(); // refresh payment history
      }
    }, 4000);
    // Stop polling after 3 minutes
    const timeout = setTimeout(() => { clearInterval(interval); if (stkState === "waiting") { setStkState("failed"); setStkMessage("Payment timed out. Ask tenant to check their phone."); } }, 180000);
    return () => { clearInterval(interval); clearTimeout(timeout); };
  }, [stkState, stkPaymentId, fetchTenant]);

  async function sendStkPush() {
    if (!tenant) return;
    setStkState("sending"); setStkMessage("");
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const dueDate = new Date(year, month - 1, tenant.dueDay);

    const res = await fetch("/api/mpesa/stk-push", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId: tenant.id, amount: tenant.monthlyRent, phone: stkPhone || tenant.phone, month, year, dueDate: dueDate.toISOString(), lateFee: 0 }),
    });

    const data = await res.json();
    if (!res.ok) { setStkState("failed"); setStkMessage(data.error || "STK Push failed"); return; }

    setStkPaymentId(data.paymentId);
    setStkState("waiting");
    setStkMessage(data.message || "Check your phone and enter M-Pesa PIN to complete payment.");
  }

  async function payViaPesapal() {
    if (!tenant) return;
    setPesapalLoading(true);
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const res = await fetch("/api/pesapal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId: tenant.id, amount: tenant.monthlyRent, month, year }),
    });
    const data = await res.json();
    setPesapalLoading(false);
    if (data.redirect_url) window.location.href = data.redirect_url;
    else if (data.error) { setStkState("failed"); setStkMessage(data.error); }
  }

  function copyAccountRef() {
    navigator.clipboard.writeText(tenant!.id);
  }

  async function updateStatus() {
    if (!tenant) return;
    await fetch(`/api/tenants/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus }) });
    setTenant({ ...tenant, status: newStatus });
    setEditStatus(false);
  }

  if (loading) return <DashboardLayout><div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>;
  if (!tenant) return null;

  const totalPaid = tenant.payments.reduce((s, p) => s + paidAmountOf(p), 0);
  const totalOwed = tenant.payments.reduce((s, p) => s + balanceOf(p), 0);

  return (
    <DashboardLayout>
      <Link href="/tenants" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6"><ArrowLeft className="w-4 h-4" />Back to tenants</Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0"><span className="text-blue-700 font-bold text-xl">{tenant.name.charAt(0).toUpperCase()}</span></div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{tenant.name}</h1>
                <div className="flex items-center gap-2 mt-1">
                  {editStatus ? (
                    <div className="flex items-center gap-1">
                      <Select size="sm" className="w-28" value={newStatus} onChange={setNewStatus} options={[{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }]} />
                      <button onClick={updateStatus} className="p-0.5 text-green-600"><Check className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setEditStatus(false)} className="p-0.5 text-slate-400"><X className="w-3.5 h-3.5" /></button>
                    </div>
                  ) : (
                    <>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${tenant.status === "active" ? "text-green-700 bg-green-100" : "text-slate-600 bg-slate-100"}`}>{tenant.status}</span>
                      <button onClick={() => setEditStatus(true)} className="text-slate-400"><Pencil className="w-3 h-3" /></button>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-3 text-sm">
              {tenant.email && <div className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />{tenant.email}</div>}
              {tenant.phone && <div className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />{tenant.phone}</div>}
              <div className="flex items-center gap-2 text-slate-600"><Building2 className="w-4 h-4 text-slate-400 flex-shrink-0" /><Link href={`/properties/${tenant.property.id}`} className="hover:text-blue-600">{tenant.property.name}{tenant.unitNumber ? ` · Unit ${tenant.unitNumber}` : ""}</Link></div>
              <div className="flex items-center gap-2 text-slate-600"><Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />From {formatDate(tenant.leaseStart)}{tenant.leaseEnd ? ` to ${formatDate(tenant.leaseEnd)}` : " (ongoing)"}</div>
              <div className="flex items-center gap-2 text-slate-600"><CreditCard className="w-4 h-4 text-slate-400 flex-shrink-0" />Due on the {tenant.dueDay}{tenant.dueDay===1?"st":tenant.dueDay===2?"nd":tenant.dueDay===3?"rd":"th"} of each month</div>
            </div>
            {tenant.notes && <div className="mt-4 pt-4 border-t border-slate-100"><p className="text-xs text-slate-500 mb-1">Notes</p><p className="text-sm text-slate-700">{tenant.notes}</p></div>}
          </div>

          {/* M-Pesa Pay Bill - auto-recorded when tenant pays */}
          {paymentConfig.mpesaShortcode && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center"><Smartphone className="w-4 h-4 text-green-600" /></div>
                <div><h3 className="font-semibold text-slate-900 text-sm">M-Pesa Pay Bill</h3><p className="text-xs text-slate-500">Auto-recorded when tenant pays</p></div>
              </div>
              <p className="text-xs text-slate-600 mb-2">Share with tenant — payment is recorded automatically:</p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center bg-slate-50 rounded-lg px-3 py-2"><span className="text-slate-500">Business No.</span><span className="font-mono font-semibold">{paymentConfig.mpesaShortcode}</span></div>
                <div className="flex justify-between items-center bg-slate-50 rounded-lg px-3 py-2">
                  <span className="text-slate-500">Account</span>
                  <div className="flex items-center gap-1"><code className="font-mono text-xs truncate max-w-[120px]">{tenant.id}</code><button onClick={copyAccountRef} className="p-1 rounded hover:bg-slate-200" title="Copy"><Copy className="w-3.5 h-3.5 text-slate-500" /></button></div>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-2">Tenant: Lipa Na M-Pesa → Pay Bill → Business No. → Account → Amount</p>
            </div>
          )}

          {/* Pesapal - M-Pesa, card, bank - auto-recorded */}
          {paymentConfig.pesapalEnabled && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center"><Banknote className="w-4 h-4 text-blue-600" /></div>
                <div><h3 className="font-semibold text-slate-900 text-sm">Pay via Pesapal</h3><p className="text-xs text-slate-500">M-Pesa, card, or bank — auto-recorded</p></div>
              </div>
              <button onClick={payViaPesapal} disabled={pesapalLoading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2">
                {pesapalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Banknote className="w-4 h-4" />}
                {pesapalLoading ? "Redirecting..." : "Pay Now"}
              </button>
            </div>
          )}

          {/* M-Pesa STK Push - optional prompt */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center"><Smartphone className="w-4 h-4 text-green-600" /></div>
              <div><h3 className="font-semibold text-slate-900 text-sm">Request M-Pesa (prompt)</h3><p className="text-xs text-slate-500">Push payment prompt to tenant&apos;s phone</p></div>
            </div>

            {stkState === "idle" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Phone number</label>
                  <input type="tel" value={stkPhone || tenant.phone || ""} onChange={e => setStkPhone(e.target.value)} placeholder={tenant.phone || "0712345678"} className="w-full px-3 py-2 rounded-lg border border-slate-200 text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <div className="bg-slate-50 rounded-lg px-3 py-2 text-xs text-slate-600 flex justify-between">
                  <span>Amount</span><span className="font-semibold text-slate-900">{formatCurrency(tenant.monthlyRent)}</span>
                </div>
                <button onClick={() => { setStkPhone(stkPhone || tenant.phone || ""); sendStkPush(); }} disabled={!tenant.phone && !stkPhone} className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition-colors flex items-center justify-center gap-2">
                  <Smartphone className="w-4 h-4" />Send M-Pesa Request
                </button>
              </div>
            )}

            {stkState === "sending" && (
              <div className="text-center py-4">
                <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-2" />
                <p className="text-sm text-slate-600">Sending payment request...</p>
              </div>
            )}

            {stkState === "waiting" && (
              <div className="text-center py-4">
                <Loader2 className="w-8 h-8 text-green-600 animate-spin mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-900 mb-1">Waiting for payment...</p>
                <p className="text-xs text-slate-500">{stkMessage}</p>
                <p className="text-xs text-slate-400 mt-2">This page will update automatically</p>
              </div>
            )}

            {stkState === "success" && (
              <div className="text-center py-4">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
                <p className="text-sm font-semibold text-green-700 mb-1">Payment Confirmed!</p>
                <p className="text-xs text-slate-500 mb-3">{stkMessage}</p>
                <button onClick={() => { setStkState("idle"); setStkPaymentId(null); }} className="text-sm text-blue-600 hover:text-blue-700 font-medium">Send another request</button>
              </div>
            )}

            {stkState === "failed" && (
              <div className="text-center py-4">
                <XCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
                <p className="text-sm font-medium text-red-700 mb-1">Request failed</p>
                <p className="text-xs text-slate-500 mb-3">{stkMessage}</p>
                <button onClick={() => { setStkState("idle"); setStkPaymentId(null); }} className="text-sm text-blue-600 font-medium">Try again</button>
              </div>
            )}
          </div>

          {/* Financial summary */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h3 className="font-semibold text-slate-900 mb-4">Financial Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between"><span className="text-sm text-slate-500">Monthly rent</span><span className="text-sm font-semibold text-slate-900">{formatCurrency(tenant.monthlyRent)}</span></div>
              <div className="flex justify-between"><span className="text-sm text-slate-500">Total collected</span><span className="text-sm font-semibold text-green-700">{formatCurrency(totalPaid)}</span></div>
              <div className="flex justify-between"><span className="text-sm text-slate-500">Outstanding</span><span className="text-sm font-semibold text-orange-600">{formatCurrency(totalOwed)}</span></div>
            </div>
          </div>
        </div>

        {/* Payments */}
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Payment History</h2>
            <Link href={`/payments/new?tenantId=${tenant.id}`} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2 rounded-lg transition-colors"><Plus className="w-4 h-4" />Log payment</Link>
          </div>
          {tenant.payments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <CreditCard className="w-10 h-10 text-slate-200 mx-auto mb-3" />
              <p className="text-slate-500 text-sm">No payments recorded yet</p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="divide-y divide-slate-100">
                {tenant.payments.map(p => (
                  <div key={p.id} className="px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 text-sm">{getMonthName(p.month)} {p.year}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Due {formatDate(p.dueDate)}{p.paidDate ? ` · Paid ${formatDate(p.paidDate)}` : ""}{p.paymentMethod ? ` · ${p.paymentMethod}` : ""}</p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap flex-shrink-0">
                      <div className="text-right"><p className="text-sm font-semibold text-slate-900">{formatCurrency(p.amount)}</p>{p.lateFee > 0 && <p className="text-xs text-red-500">+{formatCurrency(p.lateFee)} late fee</p>}{paidAmountOf(p) > 0 && p.status !== "paid" && <p className="text-xs text-orange-600">{formatCurrency(paidAmountOf(p))} paid · {formatCurrency(balanceOf(p))} left</p>}</div>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${getStatusColor(p.status)}`}>{p.status}</span>
                      {p.receiptNumber && <Link href={`/receipts/${p.id}`} title="View receipt"><Receipt className="w-4 h-4 text-slate-400 hover:text-blue-600 transition-colors" /></Link>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
