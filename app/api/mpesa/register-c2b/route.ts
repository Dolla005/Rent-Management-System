import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { registerC2bUrls } from "@/lib/mpesa";

/** Register C2B callback URLs for Pay Bill auto-recording. Run once per shortcode. */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const shortcode = process.env.MPESA_SHORTCODE;
    if (!shortcode) return NextResponse.json({ error: "MPESA_SHORTCODE not set" }, { status: 400 });

    const result = await registerC2bUrls(shortcode);
    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
