import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const mpesaKeys = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY", "MPESA_CALLBACK_URL"];
  const mpesaConfigured = mpesaKeys.every((k) => process.env[k]);

  const pesapalKeys = ["PESAPAL_CONSUMER_KEY", "PESAPAL_CONSUMER_SECRET"];
  const pesapalHasKeys = pesapalKeys.every((k) => process.env[k]);
  const pesapalConfigured = pesapalHasKeys && !!process.env.PESAPAL_IPN_ID;

  return NextResponse.json({
    mpesaShortcode: process.env.MPESA_SHORTCODE || null,
    mpesaConfigured,
    mpesaMissing: mpesaKeys.filter((k) => !process.env[k]),
    pesapalEnabled: pesapalConfigured,
    pesapalConfigured,
    pesapalHasKeys,
    pesapalNeedsIpnId: pesapalHasKeys && !process.env.PESAPAL_IPN_ID,
  });
}
