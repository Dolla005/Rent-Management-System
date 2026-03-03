"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import DashboardLayout from "@/components/DashboardLayout";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

function PesapalCallbackContent() {
  const searchParams = useSearchParams();
  const paymentId = searchParams.get("paymentId");
  const [status, setStatus] = useState<"loading" | "success" | "failed" | "pending">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!paymentId) {
      setStatus("failed");
      setMessage("Invalid callback");
      return;
    }
    fetch(`/api/payments/${paymentId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.status === "paid") {
          setStatus("success");
          setMessage("Payment recorded successfully!");
        } else if (d?.status === "pending") {
          setStatus("pending");
          setMessage("Payment is being processed. Please refresh in a moment.");
        } else {
          setStatus("failed");
          setMessage(d?.error || "Payment could not be verified.");
        }
      })
      .catch(() => {
        setStatus("failed");
        setMessage("Could not verify payment status.");
      });
  }, [paymentId]);

  return (
    <DashboardLayout>
      <div className="max-w-md mx-auto text-center py-16">
        {status === "loading" && (
          <>
            <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-slate-600">Verifying your payment...</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-900 mb-2">Payment Successful!</h2>
            <p className="text-slate-600 mb-6">{message}</p>
            <Link href="/dashboard" className="text-blue-600 font-medium hover:underline">
              Return to Dashboard
            </Link>
          </>
        )}
        {status === "pending" && (
          <>
            <Loader2 className="w-16 h-16 text-amber-600 animate-spin mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-900 mb-2">Processing</h2>
            <p className="text-slate-600 mb-6">{message}</p>
            <Link href="/dashboard" className="text-blue-600 font-medium hover:underline">
              Return to Dashboard
            </Link>
          </>
        )}
        {status === "failed" && (
          <>
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-slate-900 mb-2">Payment Issue</h2>
            <p className="text-slate-600 mb-6">{message}</p>
            <Link href="/dashboard" className="text-blue-600 font-medium hover:underline">
              Return to Dashboard
            </Link>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function PesapalCallbackPage() {
  return (
    <Suspense fallback={<DashboardLayout><div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div></DashboardLayout>}>
      <PesapalCallbackContent />
    </Suspense>
  );
}
