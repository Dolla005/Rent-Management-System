const MPESA_BASE_URL =
  process.env.MPESA_ENV === "sandbox"
    ? "https://sandbox.safaricom.co.ke"
    : "https://api.safaricom.co.ke";

export async function getMpesaAccessToken(): Promise<string> {
  const key = process.env.MPESA_CONSUMER_KEY!;
  const secret = process.env.MPESA_CONSUMER_SECRET!;
  const credentials = Buffer.from(`${key}:${secret}`).toString("base64");

  const res = await fetch(
    `${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`,
    {
      headers: {
        Authorization: `Basic ${credentials}`,
      },
      cache: "no-store",
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to get M-Pesa access token: ${res.statusText}`);
  }

  const data = await res.json();
  return data.access_token as string;
}

export function getMpesaTimestamp(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    now.getFullYear().toString() +
    pad(now.getMonth() + 1) +
    pad(now.getDate()) +
    pad(now.getHours()) +
    pad(now.getMinutes()) +
    pad(now.getSeconds())
  );
}

export function getMpesaPassword(timestamp: string): string {
  const shortcode = process.env.MPESA_SHORTCODE!;
  const passkey = process.env.MPESA_PASSKEY!;
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

export async function initiateStkPush({
  phone,
  amount,
  accountReference,
  transactionDesc,
}: {
  phone: string;
  amount: number;
  accountReference: string;
  transactionDesc: string;
}) {
  const accessToken = await getMpesaAccessToken();
  const timestamp = getMpesaTimestamp();
  const password = getMpesaPassword(timestamp);
  const shortcode = process.env.MPESA_SHORTCODE!;
  const callbackUrl = process.env.MPESA_CALLBACK_URL?.trim()
    || (process.env.NEXTAUTH_URL?.trim() ? `${process.env.NEXTAUTH_URL.replace(/\/$/, "")}/api/mpesa/callback` : "");
  if (!callbackUrl) throw new Error("MPESA_CALLBACK_URL or NEXTAUTH_URL required for STK Push");

  // Normalize phone: strip leading 0 or + and ensure it starts with 254
  const normalizedPhone = normalizePhone(phone);

  const body = {
    BusinessShortCode: shortcode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: "CustomerPayBillOnline",
    Amount: Math.ceil(amount),
    PartyA: normalizedPhone,
    PartyB: shortcode,
    PhoneNumber: normalizedPhone,
    CallBackURL: callbackUrl,
    AccountReference: accountReference,
    TransactionDesc: transactionDesc,
  };

  const res = await fetch(`${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  if (!res.ok || data.errorCode) {
    throw new Error(
      data.errorMessage || data.ResponseDescription || "STK Push failed"
    );
  }

  return data as {
    MerchantRequestID: string;
    CheckoutRequestID: string;
    ResponseCode: string;
    ResponseDescription: string;
    CustomerMessage: string;
  };
}

/** Register C2B confirmation/validation URLs for Pay Bill - enables auto-recording when tenants pay without prompts */
export async function registerC2bUrls(shortcode: string) {
  const accessToken = await getMpesaAccessToken();
  const baseUrl = process.env.NEXTAUTH_URL || process.env.MPESA_CALLBACK_BASE || "https://yourdomain.com";
  const confirmationUrl = `${baseUrl}/api/mpesa/c2b-confirmation`;
  const validationUrl = `${baseUrl}/api/mpesa/c2b-validation`;

  const res = await fetch(`${MPESA_BASE_URL}/mpesa/c2b/v1/registerurl`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ShortCode: shortcode,
      ResponseType: "Completed",
      ConfirmationURL: confirmationUrl,
      ValidationURL: validationUrl,
    }),
  });

  const data = await res.json();

  if (!res.ok || data.errorCode) {
    throw new Error(
      data.errorMessage || data.ResponseDescription || "C2B URL registration failed"
    );
  }

  return data as { ConversationID: string; OriginatorConversationID: string; ResponseDescription: string };
}

export async function queryStkStatus(checkoutRequestId: string) {
  const accessToken = await getMpesaAccessToken();
  const timestamp = getMpesaTimestamp();
  const password = getMpesaPassword(timestamp);
  const shortcode = process.env.MPESA_SHORTCODE!;

  const res = await fetch(`${MPESA_BASE_URL}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: timestamp,
      CheckoutRequestID: checkoutRequestId,
    }),
  });

  const data = await res.json();
  return data;
}

function normalizePhone(phone: string): string {
  // Remove spaces, dashes, parentheses
  let cleaned = phone.replace(/[\s\-()]/g, "");

  if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  } else if (cleaned.startsWith("0")) {
    cleaned = "254" + cleaned.slice(1);
  }

  if (!cleaned.startsWith("254")) {
    cleaned = "254" + cleaned;
  }

  return cleaned;
}
