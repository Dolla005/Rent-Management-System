import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { registerIpnUrl } from "@/lib/pesapal";

/** Register Pesapal IPN URL. Run once to get PESAPAL_IPN_ID for .env */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const hint = "Add PESAPAL_CONSUMER_KEY & PESAPAL_CONSUMER_SECRET in Vercel → Settings → Environment Variables, then redeploy.";
  try {
    const baseUrl = (process.env.NEXTAUTH_URL || process.env.PESAPAL_CALLBACK_BASE)?.trim();
    if (!baseUrl) return NextResponse.json({ error: "NEXTAUTH_URL or PESAPAL_CALLBACK_BASE required", hint }, { status: 400 });

    const hasKeys = process.env.PESAPAL_CONSUMER_KEY?.trim() && process.env.PESAPAL_CONSUMER_SECRET?.trim();
    if (!hasKeys) return NextResponse.json({ error: "Missing PESAPAL_CONSUMER_KEY or PESAPAL_CONSUMER_SECRET", hint }, { status: 400 });

    const ipnUrl = `${baseUrl.replace(/\/$/, "")}/api/pesapal/ipn`;
    const ipnId = await registerIpnUrl(ipnUrl);
    return NextResponse.json({
      success: true,
      ipn_id: ipnId,
      ipn_url: ipnUrl,
      message: "Add PESAPAL_IPN_ID=" + ipnId + " to your .env",
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    return NextResponse.json({ error: msg, hint }, { status: 500 });
  }
}
