# FURMA — Proof of Restoration Platform

**FURMA** ("Solution" / "Remedy") is a decentralized, independently verified public infrastructure restoration and accountability platform, starting with community water points in Ethiopia.

Unlike traditional reporting tools where "repaired" is merely an unverified claim by the technician or institution, FURMA enforces a strict **7-step Proof of Restoration** lifecycle and ties funding/escrow releases to cryptographic, independent verification.

---

## 🏛️ Project Architecture

```
FURMA/
│
├── frontend/             # React 19 + TypeScript + Vite UI
│   ├── public/           # Videos, images, and static assets
│   ├── src/
│   │   ├── components/   # Shared UI components
│   │   ├── layouts/      # Portal and public layouts
│   │   ├── pages/        # Role-based portals (Citizen, Tech, Institution, Verifier, Funder)
│   │   ├── features/     # Domain features (Incidents, Water-points, Verification, Funding)
│   │   ├── hooks/        # Custom React hooks
│   │   ├── services/     # API & Solana RPC client integrations
│   │   ├── types/        # TypeScript interfaces & domain types
│   │   └── App.tsx       # Root application & routing
│   └── package.json
│
├── backend/              # Node.js + Express + TypeScript + Prisma ORM
│   ├── src/
│   │   ├── config/       # Environment & Solana RPC configuration
│   │   ├── middleware/   # JWT auth, role RBAC, validation & error handlers
│   │   ├── modules/      # Modular business domains (Auth, Incidents, Repairs, etc.)
│   │   ├── blockchain/   # Solana Anchor program interaction & event listeners
│   │   └── server.ts     # API entrypoint
│   ├── prisma/           # Prisma schema & database migrations
│   └── package.json
│
├── programs/             # Solana Anchor Smart Contracts
│   └── furma/            # On-chain state machine, incident registry & escrow vault
│       ├── programs/
│       ├── tests/
│       └── Anchor.toml
│
├── docs/                 # System Documentation
│   ├── ARCHITECTURE.md   # System design & restoration state machine
│   ├── API.md            # REST API specifications
│   ├── DATABASE.md       # Database schema & entity relationships
│   └── SECURITY.md       # Verification guarantees & anti-collusion rules
│
├── .gitignore
└── README.md
```

---

## 🌊 The 7-Step Proof of Restoration Lifecycle

| Step | Phase | Role | Description |
|---|---|---|---|
| **1** | Report | Citizen | Resident submits failed water point incident with GPS coordinates & media. |
| **2** | Corroborate | Citizens | Neighboring community members corroborate report (preventing spam/false alarms). |
| **3** | Accept Responsibility | Institution | Named utility/woreda formally takes ownership and accountability. |
| **4** | Assign Technician | Institution | Specific certified technician is assigned to work order. |
| **5** | Submit Evidence *(Claimed)* | Technician | Technician completes physical repair and uploads before/after photos and parts log. |
| **6** | Independent Verification *(The Proof)* | Independent Verifier | **Third-party verifier (neither tech nor utility) verifies water is flowing.** |
| **7** | Close or Dispute | System / Verifier | If verified & corroborated, incident closes & funds release; otherwise stays disputed. |

---

## 🚀 Quick Start

### 1. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 2. Backend
```bash
cd backend
npm install
npx prisma generate
npm run dev
```

### 3. Solana Anchor Program
```bash
cd programs/furma
anchor build
anchor test
```
