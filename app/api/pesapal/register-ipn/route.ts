import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { registerIpnUrl } from "@/lib/pesapal";

/** Register Pesapal IPN URL. Run once to get PESAPAL_IPN_ID for .env */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const baseUrl = process.env.NEXTAUTH_URL || process.env.PESAPAL_CALLBACK_BASE;
    if (!baseUrl) return NextResponse.json({ error: "NEXTAUTH_URL or PESAPAL_CALLBACK_BASE required" }, { status: 400 });

    const ipnUrl = `${baseUrl}/api/pesapal/ipn`;
    const ipnId = await registerIpnUrl(ipnUrl);
    return NextResponse.json({
      success: true,
      ipn_id: ipnId,
      ipn_url: ipnUrl,
      message: "Add PESAPAL_IPN_ID=" + ipnId + " to your .env",
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
