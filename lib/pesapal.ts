const PESAPAL_BASE =
  process.env.PESAPAL_ENV === "production"
    ? "https://pay.pesapal.com/v3/api"
    : "https://cybqa.pesapal.com/pesapalv3/api";

export async function getPesapalToken(): Promise<string> {
  const key = process.env.PESAPAL_CONSUMER_KEY!;
  const secret = process.env.PESAPAL_CONSUMER_SECRET!;

  const res = await fetch(`${PESAPAL_BASE}/Auth/RequestToken`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ consumer_key: key, consumer_secret: secret }),
    cache: "no-store",
  });

  const text = await res.text();
  let data: { token?: string; error?: { message?: string; code?: string } | string; message?: string };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Pesapal auth returned non-JSON: ${text.slice(0, 100)}`);
  }
  if (!res.ok || data.error || !data.token) {
    const errMsg = typeof data.error === "object" ? data.error?.message : data.error ?? data.message ?? "";
    throw new Error(String(errMsg || `Pesapal auth failed (${res.status})`));
  }
  return data.token;
}

export async function registerIpnUrl(url: string): Promise<string> {
  const token = await getPesapalToken();

  const res = await fetch(`${PESAPAL_BASE}/URLSetup/RegisterIPN`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, ipn_notification_type: "GET" }),
  });

  const text = await res.text();
  let data: { ipn_id?: string; error?: { message?: string } | string; message?: string };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Pesapal RegisterIPN returned non-JSON (${res.status}): ${text.slice(0, 120)}`);
  }
  if (!res.ok || data.error) {
    const errMsg = typeof data.error === "object" ? data.error?.message : data.error ?? data.message ?? "";
    throw new Error(String(errMsg || "IPN registration failed"));
  }
  return data.ipn_id!;
}

export async function submitOrder(params: {
  id: string;
  amount: number;
  description: string;
  callbackUrl: string;
  notificationId: string;
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
}): Promise<{ redirect_url: string; order_tracking_id: string }> {
  const token = await getPesapalToken();
  const baseUrl = process.env.NEXTAUTH_URL || process.env.PESAPAL_CALLBACK_BASE || "";

  const body = {
    id: params.id.replace(/[^a-zA-Z0-9\-_.:]/g, "").slice(0, 50),
    currency: "KES",
    amount: params.amount,
    description: params.description.slice(0, 100),
    callback_url: params.callbackUrl,
    notification_id: params.notificationId,
    billing_address: {
      email_address: params.email || "tenant@example.com",
      phone_number: params.phone || "0712345678",
      country_code: "KE",
      first_name: params.firstName || "Tenant",
      middle_name: "",
      last_name: params.lastName || "Customer",
    },
  };

  const res = await fetch(`${PESAPAL_BASE}/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok || data.error || data.status !== "200") {
    throw new Error(data.error?.message || data.message || "Submit order failed");
  }

  return {
    redirect_url: data.redirect_url,
    order_tracking_id: data.order_tracking_id,
  };
}

export async function getTransactionStatus(orderTrackingId: string): Promise<{
  payment_status_description: string;
  status_code: number;
  amount: number;
  payment_method: string;
  confirmation_code?: string;
  merchant_reference: string;
}> {
  const token = await getPesapalToken();

  const res = await fetch(
    `${PESAPAL_BASE}/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  );

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || data.message || "Get status failed");
  }

  return {
    payment_status_description: data.payment_status_description,
    status_code: data.status_code,
    amount: data.amount,
    payment_method: data.payment_method,
    confirmation_code: data.confirmation_code,
    merchant_reference: data.merchant_reference,
  };
}
