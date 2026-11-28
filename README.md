# FURMA — Proof of Restoration Platform

**FURMA** (*"Solution"* / *"Remedy"*) is a decentralized, independently verified public infrastructure restoration and accountability platform, engineered specifically for community water points across Ethiopia.

Unlike legacy complaint portals where an incident is marked "resolved" simply because an institution or technician claims so, FURMA enforces an unbreakable **7-step Proof of Restoration** lifecycle. Restoration claims require cryptographic hardware evidence, GPS proximity validation, physical flow rate measurement, and third-party independent verification before escrow funds can be released.

---

## 🏛️ System Architecture

```
FURMA/
├── frontend/             # React 19 + TypeScript + Vite UI
│   ├── public/           # Static media assets & evidence documentation
│   ├── src/
│   │   ├── components/   # UI components (Flow rates, maps, status badges)
│   │   ├── layouts/      # MainLayout with offline sync banner & role navigation
│   │   ├── pages/        # Portals: Citizen, Technician, Institution, Verifier, Funder, Settings
│   │   ├── services/     # API client, Solana Ed25519 service, hardware proofs, offline queue
│   │   ├── types/        # Domain models & TypeScript interfaces
│   │   └── App.tsx       # Root routing & context providers
│   └── package.json
│
├── backend/              # Node.js + Express + TypeScript + Prisma ORM
│   ├── src/
│   │   ├── blockchain/   # Solana Devnet Memo program integration & Ed25519 signing
│   │   ├── config/       # Environment loading & production security guards
│   │   ├── db/           # Prisma client instance & production database seeder
│   │   ├── middleware/   # JWT authentication, role-based access control (RBAC), error handling
│   │   ├── modules/      # Domain modules (Auth, Incidents, Repairs, Verification, Funding, Water-Points)
│   │   └── tests/        # 20-test adversarial regression suite & Solana Devnet audit
│   ├── prisma/           # Prisma schema (SQLite WAL mode & PostgreSQL-ready)
│   └── package.json
│
├── programs/             # Solana Anchor Smart Contracts
│   └── furma/            # On-chain state machine, incident registry & milestone escrow vault
│       ├── programs/
│       ├── tests/
│       └── Anchor.toml
│
├── docs/                 # Engineering & Architecture Specifications
│   ├── ARCHITECTURE.md   # Architectural design, data flow & state machines
│   ├── API.md            # REST API schema and endpoint documentation
│   ├── DATABASE.md       # Entity-relationship diagrams & SQLite performance pragmas
│   ├── SECURITY.md       # Anti-collusion invariants & cryptographic guarantees
│   └── ANDROID.md        # Native Android packaging & hardware sensor proofs
│
├── .env.example          # Repository-wide environment template
├── CONTRIBUTING.md       # Contribution guidelines & code standards
├── SECURITY.md           # Security disclosure policy
├── LICENSE               # MIT License
└── README.md
```

---

## 🌊 The 7-Step Proof of Restoration Lifecycle

| Step | Phase | Primary Actor | Cryptographic & System Invariant |
| :---: | :--- | :--- | :--- |
| **1** | **Report Incident** | Citizen Resident | Validates water point ID/code within Ethiopia coordinates ($3.0^\circ\text{ - }15.0^\circ\text{ N}$, $32.5^\circ\text{ - }48.5^\circ\text{ E}$). |
| **2** | **Community Corroboration** | Neighboring Residents | **Anti-Collusion Invariant**: Reporting citizen cannot corroborate their own report. Prevents spam and self-inflation. |
| **3** | **Accept Responsibility** | Public Water Bureau | Formally binds the regional utility or woreda water desk to legal SLA accountability. |
| **4** | **Dispatch Technician** | Institution | Assigns a certified pump technician with license credentials. |
| **5** | **Submit Repair Claim** | Assigned Technician | **Authorization Invariant**: Only the assigned technician can claim the work order. Uploads replaced parts log and computes SHA-256 evidence digest. Status transitions to `REPAIR_CLAIMED`. |
| **6** | **Independent Verification** | Independent Field Verifier | **Separation of Duties**: Verifier cannot be the technician, institution, or reporting citizen. Verifier must be on-site with GPS hardware proof and record positive water flow rate ($> 0\text{ L/min}$). Anchors proof onto Solana Devnet. |
| **7** | **Escrow Disbursement / Dispute** | Funder / Smart Contract | Milestone escrow funds release **only** if status is `VERIFIED`. Disputed repairs remain strictly locked for re-work. Concurrency guarded by atomic database locks. |

---

## 🌐 Localization & Internationalization

FURMA features comprehensive, native 4-language localization and bidirectional layout rendering:

- **English (EN)**: Default international working language.
- **Amharic (AM - አማርኛ)**: National working language of Ethiopia.
- **Afaan Oromoo (OM)**: Regional language of Oromia.
- **Arabic (AR - العربية)**: Full Right-to-Left (RTL) layout switching with mirrored navigation and localized numerals.

---

## 🚀 Quick Start Guide

### Prerequisites

- **Node.js**: `v20.x` or `v22.x` LTS
- **npm**: `v10.x` or later
- **Git**

---

### Step 1: Clone & Configure Environment

```bash
git clone https://github.com/YUD-west/FURMA.git
cd FURMA

# Configure Backend Environment
cp backend/.env.example backend/.env

# Configure Frontend Environment
cp frontend/.env.example frontend/.env
```

The default values in `backend/.env.example` work out-of-the-box for local development with zero external dependencies:
- **Database**: SQLite persistent storage in WAL mode (`backend/prisma/dev.db`)
- **Port**: `4000`
- **Solana RPC**: `https://api.devnet.solana.com`

---

### Step 2: Backend Setup & Database Seeding

```bash
cd backend
npm install
npx prisma generate
```

Start the backend API server:
```bash
npm run dev
```

*Note: On initial startup, the backend automatically seeds initial test users, water points across Ambo, Oromia, and pre-staged restoration lifecycles.*

---

### Step 3: Frontend Setup

Open a second terminal window:

```bash
cd frontend
npm install
npm run dev
```

The web application will be live at:
👉 **`http://localhost:5173`**

---

## 🧪 Running Automated Tests

FURMA includes an adversarial regression suite that verifies role-based access control, state machine invariants, race conditions, and Solana cryptographic signing:

```bash
cd backend
npm test
```

### What the Test Suite Verifies (20 Passing Tests):
1. SQLite persistent database connectivity & WAL performance pragmas.
2. End-to-end 7-step restoration lifecycle progression (`REPORTED` → `ACCEPTED` → `ASSIGNED` → `REPAIR_CLAIMED` → `VERIFIED` → `CLOSED`).
3. Dual-key water point resolution (primary UUID or public code like `WP-ETH-AM-002`).
4. Role-based access control (unauthorized requests return `401 Unauthorized` or `403 Forbidden`).
5. **Anti-Collusion Enforcement**:
   - Technician cannot verify their own repair work (`403 Forbidden`).
   - Managing institution cannot verify its own asset (`403 Forbidden`).
   - Reporting citizen cannot corroborate their own report (`403 Forbidden`).
   - Reporting citizen cannot act as independent verifier (`403 Forbidden`).
6. **Physical & Geographical Invariants**:
   - Restored verification claiming `0 L/min` flow rate rejected (`400 Bad Request`).
   - GPS coordinates outside Ethiopia boundary rejected (`400 Bad Request`).
7. **Concurrency & Anti-Double-Spend**: Simultaneous parallel escrow release requests tested via `Promise.all` guarantee exactly one `200 OK` and one `409 Conflict`.
8. Dispute workflows & escrow locking when water flow is rejected.

---

## ⛓️ Solana Blockchain Integration

FURMA uses Solana Devnet to anchor immutable, tamper-evident proof records for every verified water point restoration.

### Cryptographic Attestation Architecture
- **Instruction**: Serialized into official Solana Memo Program instructions (`MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr`).
- **Signing**: Transactions are cryptographically signed with authentic 88-character base58 Ed25519 signatures derived from operational keypairs against live Devnet blockhashes.
- **Audit Verification Tool**: Run the standalone independent Solana Devnet verification script:
  ```bash
  cd backend
  npx tsx src/tests/solana-devnet-audit.ts
  ```

---

## 📦 Production Build & Deployment

### Compile Both Applications

```bash
# Build Frontend
cd frontend
npm run build

# Build Backend
cd ../backend
npm run build
```

### Production Execution

To run the backend service in production:
```bash
cd backend
NODE_ENV=production JWT_SECRET="your_production_64_char_secret" node dist/server.js
```

---

## 📄 License & Security

- **License**: Released under the [MIT License](LICENSE).
- **Security Policy**: Read [SECURITY.md](SECURITY.md) for vulnerability disclosure protocols.
- **Contributing**: Read [CONTRIBUTING.md](CONTRIBUTING.md) for pull request guidelines.
