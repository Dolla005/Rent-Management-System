# Deploy Rent-Man to Vercel

## 1. Create Turso Database (free)

Turso is required because Vercel's serverless environment can't use local SQLite files.

```bash
# Install Turso CLI: https://docs.turso.tech/cli
# Or: npm install -g turso

turso login
turso db create rent-man
turso db show rent-man
turso db tokens create rent-man
```

Save the **database URL** (looks like `libsql://rent-man-xxx.turso.io`) and the **auth token**.

## 2. Initialize Turso database

Prisma Migrate doesn't work with Turso's HTTP API. Apply the schema manually:

```bash
# Replace 'rent-man' with your database name from step 1
turso db shell rent-man < prisma/turso-init.sql
```

## 3. Deploy to Vercel

1. Push your code to GitHub (create a repo if needed).
2. Go to [vercel.com](https://vercel.com) → Sign in → **Add New Project**.
3. Import your `rent-man` repository.
4. Before deploying, add **Environment Variables**:

| Variable | Value | Notes |
|----------|-------|-------|
| `TURSO_DATABASE_URL` | `libsql://rent-man-xxx.turso.io` | From step 1 |
| `TURSO_AUTH_TOKEN` | Your token | From step 1 |
| `NEXTAUTH_SECRET` | Random string | e.g. `openssl rand -base64 32` |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` | **Set after first deploy** |
| `MPESA_CONSUMER_KEY` | Your key | |
| `MPESA_CONSUMER_SECRET` | Your secret | |
| `MPESA_SHORTCODE` | Your paybill | |
| `MPESA_PASSKEY` | Your passkey | |
| `MPESA_CALLBACK_URL` | `https://your-app.vercel.app/api/mpesa/callback` | Update with real URL |
| `MPESA_ENV` | `sandbox` or `production` | |
| `PESAPAL_ENV` | `production` | |
| `PESAPAL_CONSUMER_KEY` | Your key | |
| `PESAPAL_CONSUMER_SECRET` | Your secret | |
| `PESAPAL_IPN_ID` | Your IPN ID | e.g. `4a3e62f4-7837-4b31-a8c5-daaa011bb493` |

5. Deploy. Copy the deployment URL.
6. Go to **Project Settings → Environment Variables**.
7. Add/update `NEXTAUTH_URL` = `https://your-actual-url.vercel.app`.
8. **Redeploy** (Deployments → ⋮ → Redeploy).

## 4. Re-register Pesapal IPN (after deploy)

After your app is live, go to **Settings** in the app and click **Register IPN URL** again. This updates Pesapal with the new public URL so payment callbacks work.

Add the new `PESAPAL_IPN_ID` to Vercel env vars if it changes, then redeploy.

## 5. Register a user

Visit `https://your-app.vercel.app/register` and create your account. The database is empty after deploy.
