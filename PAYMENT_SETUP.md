# Payment Integration Setup

Rent-Man supports **M-Pesa** (Pay Bill + STK Push) and **Pesapal** (M-Pesa, card, bank). Follow the steps below to enable automated payment recording.

---

## Overview

| Method | How tenants pay | When payment is recorded |
|--------|-----------------|--------------------------|
| **M-Pesa Pay Bill** | Tenant pays via Pay Bill → Account = **tenant ID** | Automatically when Safaricom sends confirmation |
| **M-Pesa STK Push** | Landlord sends payment link to tenant's phone | When tenant enters PIN and payment completes |
| **Pesapal** | Tenant clicks "Pay" → redirected to Pesapal checkout | When Pesapal IPN notifies us of completed payment |

---

## 1. M-Pesa (Safaricom Daraja API)

### Prerequisites

- Safaricom Daraja API account: [developer.safaricom.co.ke](https://developer.safaricom.co.ke)
- Pay Bill or Till number (for production)
- Sandbox credentials (for testing)

### Environment variables

```env
MPESA_CONSUMER_KEY=your_consumer_key
MPESA_CONSUMER_SECRET=your_consumer_secret
MPESA_SHORTCODE=174379          # Sandbox: 174379 | Production: your Pay Bill
MPESA_PASSKEY=your_passkey      # From Daraja portal
MPESA_CALLBACK_URL=https://your-domain.com/api/mpesa/callback   # For STK Push
MPESA_ENV=sandbox               # Or "production"
```

### Setup steps

1. **Add env vars** to `.env` (local) and **Vercel → Settings → Environment Variables** (production).

2. **Register C2B URLs** (enables Pay Bill auto-recording):
   - Go to **Settings** → **Payment Integrations**
   - Click **Register C2B URLs**
   - Tenants can now pay via Pay Bill using their **tenant ID** as the account number

3. **Tell tenants how to pay via Pay Bill**:
   - **Pay Bill / Till:** `YOUR_MPESA_SHORTCODE`
   - **Account:** Their tenant ID (copy from tenant detail page — it's the long `clxxx...` string, or we can add a shorter reference)

### Important: Tenant ID as Account Reference

When a tenant pays via Pay Bill, they must enter their **tenant ID** in the "Account" field. This is the `clxxxxx...` ID shown on the tenant detail page. Landlords can copy it and share with tenants.

---

## 2. Pesapal

### Prerequisites

- Pesapal merchant account: [pesapal.com](https://www.pesapal.com)
- API credentials (Consumer Key + Consumer Secret)

### Environment variables

```env
PESAPAL_ENV=production          # Or omit for sandbox
PESAPAL_CONSUMER_KEY=your_key
PESAPAL_CONSUMER_SECRET=your_secret
PESAPAL_IPN_ID=                 # Filled after step 2 below
```

### Setup steps

1. **Add consumer key and secret** to your env (local + Vercel).

2. **Register IPN URL** (one-time):
   - Go to **Settings** → **Payment Integrations**
   - Click **Register IPN URL**
   - Copy the `PESAPAL_IPN_ID` from the success message
   - Add `PESAPAL_IPN_ID=the-id` to `.env` and Vercel env vars
   - Restart / redeploy

3. **Deploy** (if on Vercel): Redeploy after adding `PESAPAL_IPN_ID`.

---

## 3. Vercel / Production checklist

For deployments, add these in **Vercel → Project → Settings → Environment Variables**:

| Variable | Notes |
|----------|-------|
| `NEXTAUTH_URL` | `https://your-app.vercel.app` (no trailing slash) |
| `MPESA_CALLBACK_URL` | `https://your-app.vercel.app/api/mpesa/callback` |
| `PESAPAL_IPN_ID` | After registering IPN from Settings |

Safaricom and Pesapal must be able to reach your callback URLs. Use your real production URL, not `localhost`.

---

## 4. Receipt emails (optional)

When a payment is recorded (M-Pesa, Pesapal, or manual), the digital receipt is **automatically emailed to the tenant** — if the tenant has an email and Resend is configured.

1. Sign up at [resend.com](https://resend.com) (free tier: 100 emails/day)
2. Add to env:
   ```env
   RESEND_API_KEY=re_xxxx
   RESEND_FROM=Egents <receipts@yourdomain.com>   # or leave default for testing
   ```
3. Ensure tenants have an **email** when you add them
4. Emails include the full receipt and a link to view it online

---

## 5. Testing

- **M-Pesa Sandbox**: Use [Safaricom test numbers](https://developer.safaricom.co.ke/test_credentials) for STK Push. For Pay Bill, use sandbox shortcode `174379`.
- **Pesapal Sandbox**: Set `PESAPAL_ENV` to `sandbox` or omit it; use sandbox credentials from Pesapal developer portal.
- **Receipt emails**: Without `RESEND_API_KEY`, receipts are not emailed. Add tenant emails and Resend key to enable.
