# Vercel Serverless & Supabase PostgreSQL Free-Tier Deployment Guide

This guide documents the complete procedure for deploying the **FURMA** backend to **Vercel Serverless Functions** backed by a free **Supabase PostgreSQL** database, connecting with the deployed **Vercel** frontend.

---

## 1. Architecture Summary

| Component | Provider & Tier | Role | Entrypoint / Config |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vercel (Hobby Free) | React + Vite Single-Page App | Deployed root / `vite.config.ts` |
| **Backend** | Vercel Serverless (Hobby Free) | Express API routed as Serverless Lambdas | `backend/api/index.ts` + `backend/vercel.json` |
| **Database** | Supabase (Free Tier) | Managed PostgreSQL with connection pooling | Prisma schema (`postgresql` provider) |
| **Blockchain** | Solana Devnet (Public Testnet) | Verifiable restoration & conditional escrow | `@solana/web3.js` genuine Ed25519 signatures |

---

## 2. Step 1: Create Free Supabase PostgreSQL Database

1. Sign in to [Supabase](https://supabase.com) and click **"New Project"**.
2. Fill in the project details:
   - **Name**: `furma-backend` (or your choice).
   - **Database Password**: Choose a strong password and save it securely.
   - **Region**: Choose the region closest to your Vercel deployment (e.g., `EU (Frankfurt)` or `US East (N. Virginia)`).
   - **Pricing Plan**: **Free** ($0/month).
3. Once the database is provisioned, go to **Project Settings** → **Database** → **Connection string**:
   - Under **Connection pooling**, choose **Transaction mode** (Port `6543`).
   - Copy the URI for `DATABASE_URL`:
     ```text
     postgres://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1
     ```
   - Switch to **Direct connection / Session mode** (Port `5432`) and copy the URI for `DIRECT_URL`:
     ```text
     postgres://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
     ```

---

## 3. Step 2: Push Schema & Seed Data (One-Time Setup)

Because Vercel Serverless functions are stateless and spin up on demand, **database schema migrations and initial seeding must be executed from your development machine once**, rather than on every serverless lambda invocation.

In your local terminal:

```bash
cd backend

# Set the connection strings temporarily in your terminal session
# (Replace with your actual Supabase credentials)
$env:DATABASE_URL="postgres://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
$env:DIRECT_URL="postgres://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# Push the Prisma schema to Supabase PostgreSQL
npx prisma db push --schema=prisma/schema.prisma

# Seed the initial water points, roles, institutions, and demo incidents
npm run db:seed
```

> [!NOTE]
> `schema.prisma` is pre-configured with `directUrl = env("DIRECT_URL")`, ensuring Prisma migrations and schema pushes connect directly via port 5432 while runtime queries use the transaction pooler on port 6543.

---

## 4. Step 3: Deploy Backend on Vercel

1. Log in to [Vercel](https://vercel.com) and click **"Add New..."** → **"Project"**.
2. Select your repository: `YUD-west/FURMA`.
3. In the project configuration screen:
   - **Project Name**: e.g. `furma-backend`
   - **Framework Preset**: `Other`
   - **Root Directory**: Click **Edit** and select **`backend`** (Important!).
4. Expand **Environment Variables** and add the following:

| Key | Value Description | Example / Notes |
| :--- | :--- | :--- |
| `DATABASE_URL` | Supabase Transaction Pooler URL | `postgres://postgres.[ref]:[pw]@...pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | Supabase Direct Session URL | `postgres://postgres.[ref]:[pw]@...pooler.supabase.com:5432/postgres` |
| `JWT_SECRET` | 64-char random hex string | Generate locally with `openssl rand -hex 32` |
| `FRONTEND_URL` | Your deployed frontend URL | `https://your-frontend-app.vercel.app` |
| `SOLANA_RPC_URL` | Public Solana Devnet RPC | `https://api.devnet.solana.com` |
| `SOLANA_PROGRAM_ID`| Escrow Program ID | `FuRMA111111111111111111111111111111111111111` |

5. Click **"Deploy"**.

Vercel will detect `api/index.ts` and `vercel.json`, compile the TypeScript code via `npm run build`, and deploy the Express API as a serverless lambda function.

---

## 5. Step 4: Verify Backend Health

Once deployment succeeds, verify the live deployment by querying the `/health` endpoint:

```bash
curl https://your-backend-app.vercel.app/health
```

Expected JSON response:
```json
{
  "status": "ok",
  "environment": "Vercel Serverless",
  "database": "PostgreSQL (Persistent Prisma)",
  "timestamp": "2026-11-28T14:45:00.000Z"
}
```

---

## 6. Step 5: Connect Frontend to Backend

1. In the Vercel dashboard, open your existing **Frontend** project (`furma` / `frontend`).
2. Go to **Settings** → **Environment Variables**.
3. Update or add:
   - `VITE_API_URL`: `https://your-backend-app.vercel.app/api/v1`
4. Go to **Deployments** and click **"Redeploy"** on the latest commit so Vite bakes the new API URL into the client bundle.

---

## 7. Serverless Architectural Safeguards

The FURMA backend codebase includes specific safeguards engineered for serverless execution:

1. **Global Prisma Singleton (`src/db/prisma.ts`)**:
   - In serverless environments, each incoming request can trigger a new container instance.
   - The Prisma client is attached to `globalThis.prisma`, preserving connections across warm lambda invocations and preventing `FATAL: remaining connection slots are reserved for non-replication superuser connections` errors.
2. **Decoupled Server Startup (`src/server.ts`)**:
   - `app.listen()` is strictly bypassed when `process.env.VERCEL` is detected or when imported as a serverless module.
   - Seeding routines are decoupled from startup into `npm run db:seed`.
3. **Dynamic CORS (`src/server.ts`)**:
   - Express CORS is configured to dynamically accept both `FRONTEND_URL` and any Vercel preview branch deployment (`https://*-your-team.vercel.app`).
4. **URL Rewrite Routing (`backend/vercel.json`)**:
   - `{ "source": "/(.*)", "destination": "/api" }` maps all incoming API calls (`/api/v1/*` and `/health`) to the `api/index.ts` serverless handler without path truncation.

---

## 8. Free-Tier Limitations & Hackathon Operational Notes

- **Supabase Free Tier Inactivity**: Supabase pauses free-tier databases after 7 days of inactivity. If paused, click "Restore project" in the Supabase dashboard.
- **Vercel Hobby Execution Timeout**: Serverless functions have a 10-second default execution timeout. FURMA API handlers typically execute in 50–250ms, well within this window.
- **Solana Devnet Faucet**: Devnet transactions do not require real funds. Free test SOL can be requested from `https://faucet.solana.com` if broadcasting on-chain fee-sponsored transactions.
