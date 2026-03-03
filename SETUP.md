# Quick Setup

## 1. Get a free database (2 minutes)

**Neon** (recommended):
1. Go to [neon.tech](https://neon.tech) → Sign up
2. Create a project → Copy the connection string

**Vercel Postgres** (if already on Vercel):
- Project → Storage → Create Database → Postgres → Copy `POSTGRES_URL`

## 2. Configure

Create `.env` (or update it):

```
DATABASE_URL=postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000
```

Add your M-Pesa and Pesapal keys (see `.env.example`).

## 3. Sync database & run

```bash
npx prisma db push
npm run dev
```

## 4. Register

Open http://localhost:3000/register and create your account.
