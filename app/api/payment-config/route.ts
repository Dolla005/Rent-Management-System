import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  return NextResponse.json({
    mpesaShortcode: process.env.MPESA_SHORTCODE || null,
    pesapalEnabled: !!(process.env.PESAPAL_CONSUMER_KEY && process.env.PESAPAL_IPN_ID),
  });
}
