# Deploy Rent-Man to Vercel

Uses **PostgreSQL** via Neon or Vercel Postgres — both are free, work perfectly with Vercel, and require no migrations.

---

## Deploy methods (choose one)

### 1. Git push (recommended)

Connect your repo to Vercel; every push to `main` auto-deploys. Vercel builds on its servers — no local build needed.

### 2. Vercel CLI

```bash
vercel          # preview deploy
vercel --prod   # production
```

This uploads your **source code** and Vercel builds remotely. Do **not** use `--prebuilt` — that requires a local `vercel build`, which can fail on Windows.

---

## Option A: Vercel Postgres (easiest)

1. Deploy your project to Vercel (import from GitHub)
2. Go to your project → **Storage** tab → **Create Database** → **Postgres**
3. Vercel adds `POSTGRES_URL` to your env automatically
4. In **Settings → Environment Variables**, add:
   ```
   DATABASE_URL = (copy value from POSTGRES_URL)
   ```
5. Redeploy. Done.

---

## Option B: Neon (free, 2 min setup)

1. Go to [neon.tech](https://neon.tech) → Sign up (free)
2. Create a project → Copy the **connection string**
3. Add to `.env` locally and to **Vercel → Settings → Environment Variables**:
   ```
   DATABASE_URL=postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
   ```

---

## Deploy steps

1. **Create database** (Option A or B above)
2. **Push schema** (run once, locally):
   ```bash
   npx prisma db push
   ```
3. **Push to GitHub** and import in Vercel
4. Add all environment variables (see `PAYMENT_SETUP.md` for payment integration):

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | Your Postgres connection string |
| `NEXTAUTH_SECRET` | [Generate one](https://generate-secret.vercel.app/32) |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` (after first deploy) |
| `MPESA_CONSUMER_KEY` | Daraja API |
| `MPESA_CONSUMER_SECRET` | Daraja API |
| `MPESA_SHORTCODE` | Pay Bill / Till |
| `MPESA_PASSKEY` | Daraja API |
| `MPESA_CALLBACK_URL` | Optional if `NEXTAUTH_URL` is set. Else: `https://your-app.vercel.app/api/mpesa/callback` |
| `MPESA_ENV` | `sandbox` or `production` |
| `PESAPAL_ENV` | `production` |
| `PESAPAL_CONSUMER_KEY` | Pesapal dashboard |
| `PESAPAL_CONSUMER_SECRET` | Pesapal dashboard |
| `PESAPAL_IPN_ID` | After registering IPN in Settings |

5. **Deploy** → Set `NEXTAUTH_URL` → **Redeploy**
6. Visit `/register` to create your account

---

## Local development

Add to `.env`:
```
DATABASE_URL=postgresql://...  # Same Neon/Vercel Postgres URL works locally
```

Then:
```bash
npx prisma db push   # Sync schema (first time only)
npm run dev
```
