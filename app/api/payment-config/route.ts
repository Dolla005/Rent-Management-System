import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const has = (k: string) => !!process.env[k]?.trim();
  const mpesaKeys = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY"] as const;
  const mpesaBaseOk = mpesaKeys.every((k) => has(k));
  const mpesaCallbackOk = has("MPESA_CALLBACK_URL") || has("NEXTAUTH_URL");
  const mpesaConfigured = mpesaBaseOk && mpesaCallbackOk;

  const mpesaMissing = [
    ...mpesaKeys.filter((k) => !has(k)),
    ...(!mpesaCallbackOk ? ["MPESA_CALLBACK_URL or NEXTAUTH_URL"] : []),
  ];

  const pesapalKeys = ["PESAPAL_CONSUMER_KEY", "PESAPAL_CONSUMER_SECRET"];
  const pesapalHasKeys = pesapalKeys.every((k) => has(k));
  const pesapalConfigured = pesapalHasKeys && has("PESAPAL_IPN_ID");

  return NextResponse.json({
    mpesaShortcode: process.env.MPESA_SHORTCODE?.trim() || null,
    mpesaConfigured,
    mpesaMissing,
    pesapalEnabled: pesapalConfigured,
    pesapalConfigured,
    pesapalHasKeys,
    pesapalNeedsIpnId: pesapalHasKeys && !has("PESAPAL_IPN_ID"),
  });
}
