"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/DashboardLayout";
import Link from "next/link";
import { ArrowLeft, Printer, Building2, Mail } from "lucide-react";
import { formatCurrency, formatDate, getMonthName, paidAmountOf, balanceOf } from "@/lib/utils";

interface PaymentDetail { id: string; amount: number; amountPaid: number; lateFee: number; status: string; paidDate: string; dueDate: string; paymentMethod: string | null; receiptNumber: string; month: string; year: number; notes: string | null; tenant: { name: string; email: string | null; phone: string | null; unitNumber: string | null; property: { name: string; address: string } }; landlord: { name: string; businessName: string | null; email: string; phone: string | null } }

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [payment, setPayment] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailStatus, setEmailStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [emailMessage, setEmailMessage] = useState<string>("");

  useEffect(() => {
    fetch(`/api/payments/${id}`).then(r => { if (!r.ok) { router.push("/receipts"); return null; } return r.json(); }).then(d => { if (d) { setPayment(d); setLoading(false); } });
  }, [id, router]);

  if (loading) return <DashboardLayout><div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div></DashboardLayout>;
  if (!payment || !payment.receiptNumber) return <DashboardLayout><p className="text-slate-500">No receipt found.</p></DashboardLayout>;

  const total = paidAmountOf(payment);
  const balance = balanceOf(payment);

  return (
    <DashboardLayout>
      {(emailStatus === "success" || emailStatus === "error") && (
        <div className={`print:hidden mb-4 px-4 py-3 rounded-lg text-sm font-medium ${emailStatus === "success" ? "bg-green-50 text-green-800 border border-green-200" : "bg-red-50 text-red-800 border border-red-200"}`}>
          {emailMessage}
        </div>
      )}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link href="/receipts" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"><ArrowLeft className="w-4 h-4" />Back to receipts</Link>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            onClick={async () => {
              if (!payment?.id || emailStatus === "sending") return;
              setEmailStatus("sending");
              setEmailMessage("");
              try {
                const res = await fetch(`/api/receipts/${payment.id}/send-email`, { method: "POST" });
                const data = await res.json().catch(() => ({}));
                if (data.success) {
                  setEmailStatus("success");
                  setEmailMessage(data.message || "Receipt emailed successfully.");
                } else {
                  setEmailStatus("error");
                  setEmailMessage([data.error, data.hint].filter(Boolean).join(" — ") || "Failed to send email.");
                }
              } catch {
                setEmailStatus("error");
                setEmailMessage("Network error. Check your connection and try again.");
              }
            }}
            disabled={emailStatus === "sending"}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm px-4 py-2.5 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Mail className="w-4 h-4" />{emailStatus === "sending" ? "Sending…" : "Email receipt"}
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm px-4 py-2.5 rounded-lg"><Printer className="w-4 h-4" />Print / Save PDF</button>
        </div>
      </div>
      <div className="max-w-2xl mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="bg-blue-600 px-4 sm:px-8 py-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center"><Building2 className="w-5 h-5 text-white" /></div>
                <div><h1 className="font-bold text-lg">{payment.landlord.businessName || payment.landlord.name}</h1><p className="text-blue-200 text-sm">{payment.landlord.email}</p></div>
              </div>
              <div className="text-right"><p className="text-blue-200 text-xs uppercase tracking-wide">Receipt</p><p className="font-bold text-lg">{payment.receiptNumber}</p></div>
            </div>
          </div>
          <div className="px-4 sm:px-8 py-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-8">
              <div className="min-w-0"><p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Billed to</p><p className="font-semibold text-slate-900">{payment.tenant.name}</p>{payment.tenant.email && <p className="text-sm text-slate-600">{payment.tenant.email}</p>}{payment.tenant.phone && <p className="text-sm text-slate-600">{payment.tenant.phone}</p>}</div>
              <div className="text-right"><p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Date issued</p><p className="font-semibold text-slate-900">{formatDate(payment.paidDate)}</p></div>
            </div>
            <div className="bg-slate-50 rounded-xl px-5 py-4 mb-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-slate-500 text-xs mb-0.5">Property</p><p className="font-medium text-slate-900">{payment.tenant.property.name}</p></div>
                {payment.tenant.unitNumber && <div><p className="text-slate-500 text-xs mb-0.5">Unit</p><p className="font-medium text-slate-900">{payment.tenant.unitNumber}</p></div>}
                <div><p className="text-slate-500 text-xs mb-0.5">Period</p><p className="font-medium text-slate-900">{getMonthName(payment.month)} {payment.year}</p></div>
                <div><p className="text-slate-500 text-xs mb-0.5">Payment method</p><p className="font-medium text-slate-900 capitalize">{payment.paymentMethod || "—"}</p></div>
                <div><p className="text-slate-500 text-xs mb-0.5">Due date</p><p className="font-medium text-slate-900">{formatDate(payment.dueDate)}</p></div>
                <div><p className="text-slate-500 text-xs mb-0.5">Date paid</p><p className="font-medium text-slate-900">{formatDate(payment.paidDate)}</p></div>
              </div>
            </div>
            <div className="mb-6">
              <div className="flex justify-between py-3 border-b border-slate-100"><span className="text-sm text-slate-600">Rent due</span><span className="text-sm font-medium text-slate-900">{formatCurrency(payment.amount)}</span></div>
              {payment.lateFee > 0 && <div className="flex justify-between py-3 border-b border-slate-100"><span className="text-sm text-slate-600">Late fee</span><span className="text-sm font-medium text-red-600">{formatCurrency(payment.lateFee)}</span></div>}
              <div className="flex justify-between py-4 mt-1"><span className="font-bold text-slate-900">Total paid</span><span className="font-bold text-xl text-blue-600">{formatCurrency(total)}</span></div>
              {balance > 0 && <div className="flex justify-between py-3 border-t border-slate-100"><span className="text-sm font-medium text-orange-700">Balance still due</span><span className="text-sm font-bold text-orange-700">{formatCurrency(balance)}</span></div>}
            </div>
            {payment.notes && <div className="bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 mb-6"><p className="text-xs text-yellow-700 font-medium mb-0.5">Notes</p><p className="text-sm text-yellow-800">{payment.notes}</p></div>}
            <div className="border-t border-slate-100 pt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400"><p>Official receipt issued by</p><p className="font-medium text-slate-600">{payment.landlord.businessName || payment.landlord.name}</p></div>
              <div className="text-right text-xs text-slate-400"><p>Generated by Egents</p><p className="font-medium text-slate-600">{payment.receiptNumber}</p></div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
