import { NextRequest, NextResponse } from "next/server";

/** C2B validation - Safaricom calls this before processing. We accept all to allow payment. */
export async function POST(req: NextRequest) {
  try {
    await req.json();
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: "Accepted",
    });
  } catch {
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: "Accepted",
    });
  }
}
