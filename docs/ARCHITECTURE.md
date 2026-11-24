# FURMA System Architecture

```
                               ┌─────────────────────────────────────────────────────────────┐
                               │                            USERS                            │
                               │  Citizens · Technicians · Institutions · Verifiers · Funders│
                               └──────────────────────────────┬──────────────────────────────┘
                                                              │
                                                              ▼
                               ┌─────────────────────────────────────────────────────────────┐
                               │                 REACT + TYPESCRIPT FRONTEND                 │
                               │   Interactive Lander · Responsive UX · Maps · Role Portals  │
                               └──────────────────────────────┬──────────────────────────────┘
                                                              │  REST / JSON
                                                              ▼
                               ┌─────────────────────────────────────────────────────────────┐
                               │                    NODE.JS + EXPRESS API                    │
                               │   Auth & RBAC · Validation · Lifecycle · Evidence Engine    │
                               └──────────────┬──────────────────────────────┬───────────────┘
                                              │                              │
                     ┌────────────────────────┴─────────┐                    │
                     ▼                                  ▼                    ▼
     ┌───────────────────────────────┐  ┌──────────────────────────────┐  ┌───────────────────────────────────┐
     │          POSTGRESQL           │  │        OBJECT STORAGE        │  │       SOLANA DEVNET + ANCHOR      │
     │ Users, Water Points, Incidents│  │ Photos, Flowing Water Videos │  │ Tamper-Evident Accountability     │
     │ Assignments, Audit Records    │  │ Verification Documents       │  │ Verification Attestations, Escrow │
     └───────────────────────────────┘  └──────────────────────────────┘  └───────────────────────────────────┘
```

---

## 1. Users & Stakeholder Matrix

FURMA is engineered around a zero-trust model with five distinct operational roles:

| Role | Responsibility | Allowed Actions | Strict Invariants |
|---|---|---|---|
| **Citizens** | Signal breakdown & ground truth | Report failures (GPS + photo), corroborate neighbors' reports | Cannot mark a repair complete or verify work. |
| **Institutions** | Infrastructure governance & dispatch | Formally assume SLA ownership by name, assign certified technicians | Cannot self-verify repairs or release escrow to themselves. |
| **Technicians** | Physical restoration execution | Accept work orders, submit repair claim, log parts replaced & photos | Cannot verify their own repair claim. |
| **Independent Verifiers** | Physical proof of flowing water | Field inspection, flow rate testing, flowing water video submission | **Anti-Collusion Rule**: Cannot be the technician or the managing institution. |
| **Funders** | Capital allocation & results escrow | Deposit milestone funding pools, set conditional release terms | Funds only disburse on verified, on-chain cryptographic attestations. |

---

## 2. React + TypeScript Frontend

- **Claude-Designed UI/UX Aesthetic**: Natural earth & basalt palette, Newsreader serif and Schibsted Grotesk typography, subtle ambient particle engine, and smooth parallax depth effects.
- **Geographic Maps**: Interactive regional map visualizing water point health (Ambo, Guder, West Shewa), functional telemetry, and open incident pins.
- **Role-Based Workspaces**:
  - `/citizen`: Geospatial breakdown reporting & crowd corroboration.
  - `/institution`: Incident triage, ownership acknowledgement, and work order assignment.
  - `/technician`: Work order queue, checklist, parts replacement logs, and before/after evidence claims.
  - `/verifier`: GPS-fenced physical inspection queue, continuous water flow video proof, and flow rate logging.
  - `/funder`: Conditional milestone escrow monitor with live Solana release execution.

---

## 3. Node.js + Express API

- **Authentication & RBAC**: JWT Bearer authentication, role-based authorization guards, and public key binding.
- **Validation**: Strict Zod schema validation on coordinate proximity, incident categories, and evidence hashes.
- **Incident Lifecycle State Machine**: Enforces non-bypassable transitions:
  `REPORTED` &rarr; `CORROBORATED` &rarr; `ACCEPTED` &rarr; `ASSIGNED` &rarr; `REPAIR_CLAIMED` &rarr; `VERIFIED` &rarr; `CLOSED`
- **Evidence Processing Pipeline**: Computes SHA-256 hashes of all uploaded media before committing references on-chain.

---

## 4. PostgreSQL (Prisma ORM)

Relational, ACID-compliant persistence for high-throughput operational state:
- `User`: Identity, role credentials, organization link, and Solana wallet public key.
- `WaterPoint`: Location (Lat/Long, region, woreda, kebele), hardware type, and operational status.
- `Incident`: Complete lifecycle ticket records and on-chain PDA addresses.
- `RepairRecord`: Technician evidence, parts replaced, and work logs.
- `VerificationRecord`: Independent verifier flow rate, video URL, verified timestamp, and signature.
- `EvidenceMetadata`: Object storage keys, MIME types, file sizes, and cryptographic SHA-256 hashes.
- `AuditRecord`: Immutable append-only audit trail logging every actor action and state change.

---

## 5. Object Storage (S3 / R2 / MinIO)

- Scalable, distributed blob storage for rich field media:
  - High-resolution citizen breakdown photos
  - Technician before/after repair photos and parts purchase receipts
  - Continuous 60-second 1080p flowing water verification video files
  - Offline GPS telemetry tracks

---

## 6. Solana Devnet + Anchor

- **Tamper-Evident Accountability**: On-chain Incident Registry PDAs track the exact history of who reported, who took ownership, who repaired, and who verified.
- **Cryptographic Verification Attestations**: Signed transactions from authorized verifiers commit evidence hashes permanently to the blockchain.
- **Conditional Escrow Vaults**: Program-Derived Addresses (PDAs) holding funding allocations that automatically or multi-sig release capital only when:
  1. `Repair evidence submitted == true`
  2. `Independent verifier attestation == VERIFIED`
  3. `Active community dispute == false`
