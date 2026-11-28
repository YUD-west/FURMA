# Vercel Serverless & Neon PostgreSQL Deployment Guide

This guide documents the complete procedure for deploying the **FURMA** backend to **Vercel Serverless Functions** backed by **Neon PostgreSQL** (connected via Vercel's Neon integration under project `FURMA`), connecting seamlessly with the deployed **Vercel** frontend.

---

## 1. Architecture Summary

| Component | Provider & Tier | Role | Entrypoint / Config |
| :--- | :--- | :--- | :--- |
| **Frontend** | Vercel (Hobby Free) | React + Vite Single-Page App | Deployed root / `vite.config.ts` |
| **Backend** | Vercel Serverless | Express API routed as Serverless Lambdas | `backend/api/index.ts` + `backend/vercel.json` |
| **Database** | Neon PostgreSQL | Serverless PostgreSQL with PgBouncer pooling | Prisma schema (`postgresql` provider) |
| **Blockchain** | Solana Devnet | Verifiable physical restoration & conditional escrow | `@solana/web3.js` genuine Ed25519 signatures |

---

## 2. Neon PostgreSQL Integration & Environment Variables

When you connect Neon to your Vercel project (named `FURMA`), Vercel automatically creates store-prefixed environment variables. The FURMA backend automatically detects and prioritizes these variables without requiring manual renaming:

| Variable | Integration Source | Purpose | Auto-Normalized Flags |
| :--- | :--- | :--- | :--- |
| `FURMA_POSTGRES_URL_POOLING` or `FURMA_POSTGRES_PRISMA_URL` | Neon Vercel Integration | **Runtime Serverless Queries**: Connects through Neon's PgBouncer connection pooler | Injects `&pgbouncer=true&connection_limit=1&sslmode=require` |
| `FURMA_POSTGRES_URL` or `FURMA_POSTGRES_URL_NON_POOLING` | Neon Vercel Integration | **Direct Session Connection**: Used by Prisma for schema push and DDL migrations | Direct port (session mode) |
| `FURMA_NEON_BASE_URL` | Neon Vercel Integration | Neon Console URL | N/A |
| `DATABASE_URL` | Standard Fallback | Used if standard variable is provided | Normalized automatically |
| `DIRECT_URL` | Standard Fallback | Used for Prisma migrations if set | Direct session mode |

---

## 3. Step 1: Push Schema to Neon PostgreSQL (One-Time Setup)

Because serverless lambdas are stateless and scale on demand, **Prisma migrations and initial schema pushes must never execute on per-request lambdas**. They should be executed once from your terminal:

```bash
cd backend

# Option A: If you have Neon variables in your backend/.env
npm run db:push

# Option B: Or pass your Neon direct connection string explicitly in your terminal
# In PowerShell:
$env:DIRECT_URL="postgres://user:password@ep-your-subdomain.us-east-2.aws.neon.tech/neondb?sslmode=require"
$env:DATABASE_URL="postgres://user:password@ep-your-subdomain-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require"
npm run db:push

# Optional: Seed initial demo data (water points, Ethiopian test users, demonstration incidents)
npm run db:seed
```

> [!NOTE]
> `npm run db:push` automatically:
> 1. Detects `FURMA_POSTGRES_URL` or `DIRECT_URL` for DDL execution (avoiding PgBouncer prepared-statement limits).
> 2. Pushes `prisma/schema.prisma` to Neon PostgreSQL.
> 3. Generates the latest `@prisma/client` binaries (`native` + `rhel-openssl-3.0.x` for Vercel).
> 4. Safely masks database credentials in log output.

---

## 4. Step 2: Configure Backend on Vercel

If you are setting up the backend project in the Vercel Dashboard:

1. Go to [Vercel Dashboard](https://vercel.com) and click **"Add New..."** → **"Project"**.
2. Select your repository: `YUD-west/FURMA`.
3. In **Project Configuration**:
   - **Project Name**: `furma-backend` (or `furma-api`)
   - **Framework Preset**: `Other`
   - **Root Directory**: Click **Edit** and choose **`backend`** (Critical!).
4. Ensure your Neon database integration is connected to this project (or that `FURMA_POSTGRES_URL_POOLING` and `FURMA_POSTGRES_URL` are present under **Environment Variables**).
5. Add the remaining required environment variables:

| Key | Example Value | Description |
| :--- | :--- | :--- |
| `JWT_SECRET` | `openssl rand -hex 32` | 64-character random hex string for authentication tokens |
| `FRONTEND_URL` | `https://furma-frontend.vercel.app` | Deployed frontend origin (strict CORS allowlist) |
| `SOLANA_RPC_URL` | `https://api.devnet.solana.com` | Solana Devnet RPC endpoint |
| `SOLANA_PROGRAM_ID`| `FuRMA111111111111111111111111111111111111111` | Conditional Escrow Program ID |

6. Click **Deploy**.

---

## 5. Step 3: Connect Frontend to Backend

1. In the Vercel Dashboard, navigate to your **Frontend** project (`FURMA`).
2. Go to **Settings** → **Environment Variables**.
3. Add / Update:
   - **Key**: `VITE_API_URL`
   - **Value**: `https://furma-backend.vercel.app/api/v1` *(replace with your actual deployed backend URL)*
4. Go to **Deployments** → Click the three dots on the latest deployment → **Redeploy** (to bake in the new `VITE_API_URL`).

---

## 6. Step 4: Verification & Live Health Checks

Once deployed, verify the live system:

### 1. Service Health Check
```bash
curl https://your-backend-app.vercel.app/health
```
Expected response:
```json
{
  "status": "ok",
  "service": "FURMA Backend API",
  "version": "1.0.0",
  "environment": "Vercel Serverless",
  "database": "Neon PostgreSQL (Prisma Pooled)",
  "timestamp": "2026-11-28T..."
}
```

### 2. Service Discovery Endpoint
```bash
curl https://your-backend-app.vercel.app/
```
Expected response includes `status: "ok"`, `pooler: "PgBouncer / Transaction Pooled"`, `documentation: "/api/v1"`.

### 3. Incidents API Endpoint
```bash
curl https://your-backend-app.vercel.app/api/v1/incidents
```
Expected response: 200 OK with list of water point restoration incidents.
