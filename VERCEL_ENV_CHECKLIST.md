# Vercel Environment Variables Checklist

Add these in **Vercel → Your Project → Settings → Environment Variables**.

## Required (core app)
| Name | Example / Notes |
|------|------------------|
| `DATABASE_URL` | `postgresql://...` from Neon or Vercel Postgres |
| `NEXTAUTH_SECRET` | Random 32+ chars. [Generate](https://generate-secret.vercel.app/32) |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` (no trailing slash) |

## M-Pesa (optional)
| Name | Example / Notes |
|------|------------------|
| `MPESA_CONSUMER_KEY` | From [Daraja](https://developer.safaricom.co.ke) |
| `MPESA_CONSUMER_SECRET` | From Daraja |
| `MPESA_SHORTCODE` | Pay Bill number (sandbox: `174379`) |
| `MPESA_PASSKEY` | From Daraja |
| `MPESA_ENV` | `sandbox` or `production` |
| `MPESA_CALLBACK_URL` | Optional if `NEXTAUTH_URL` is set |

## Pesapal (optional)
| Name | Example / Notes |
|------|------------------|
| `PESAPAL_ENV` | `production` for live payments |
| `PESAPAL_CONSUMER_KEY` | From Pesapal dashboard |
| `PESAPAL_CONSUMER_SECRET` | From Pesapal dashboard |
| `PESAPAL_IPN_ID` | From Settings → Register IPN URL |

## Receipt emails (optional)
| Name | Example / Notes |
|------|------------------|
| `RESEND_API_KEY` | From [resend.com](https://resend.com) — enables auto-sending receipts to tenant email |
| `RESEND_FROM` | `Egents <receipts@yourdomain.com>` or leave default for testing |

**After adding vars:** Redeploy from Deployments tab.
