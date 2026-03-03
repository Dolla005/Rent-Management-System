import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { registerC2bUrls } from "@/lib/mpesa";

/** Register C2B callback URLs for Pay Bill auto-recording. Run once per shortcode. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const hint = "Add vars in Vercel → Project → Settings → Environment Variables, then redeploy.";
  try {
    const shortcode = process.env.MPESA_SHORTCODE?.trim();
    if (!shortcode) {
      const missing = ["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY"]
        .filter(k => !process.env[k]?.trim());
      const needUrl = !process.env.MPESA_CALLBACK_URL?.trim() && !process.env.NEXTAUTH_URL?.trim();
      if (needUrl) missing.push("NEXTAUTH_URL or MPESA_CALLBACK_URL");
      return NextResponse.json({
        error: `Missing: ${missing.join(", ")}`,
        hint,
      }, { status: 400 });
    }

    const result = await registerC2bUrls(shortcode);
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    return NextResponse.json({ error: msg, hint }, { status: 500 });
  }
}
