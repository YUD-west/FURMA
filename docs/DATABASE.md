# FURMA Database Schema & Data Models

FURMA uses **Prisma ORM** with PostgreSQL (or SQLite in development).

## Entity Relationship Overview

```
User (Role: CITIZEN, TECHNICIAN, INSTITUTION, VERIFIER, FUNDER)
  ├── 1:N IncidentsReported
  ├── 1:N Corroborations
  ├── 1:N RepairsPerformed (as Technician)
  ├── 1:N VerificationsSubmitted (as Verifier)
  └── 1:N FundingEscrows (as Funder)

WaterPoint
  ├── 1:N Incidents
  └── N:1 ManagingOrganization

Incident
  ├── N:1 WaterPoint
  ├── N:1 Reporter (User)
  ├── N:1 ResponsibleInstitution (Organization)
  ├── N:1 AssignedTechnician (User)
  ├── 1:1 RepairRecord
  ├── 1:1 VerificationRecord
  ├── 1:N Corroborations
  └── 1:1 FundingEscrow
```

## Core Tables
- `User`: Accounts, auth credentials, public Solana wallet key, assigned role.
- `Organization`: Water utility boards, woreda water desks, NGO partners.
- `WaterPoint`: Location (Lat/Long, region, woreda, kebele), hardware type (Afridev pump, solar submersible, borehole), status.
- `Incident`: State machine tracker (`REPORTED` -> `CORROBORATED` -> `ACCEPTED` -> `ASSIGNED` -> `REPAIR_SUBMITTED` -> `VERIFIED` -> `CLOSED` or `DISPUTED`), on-chain Solana PDA reference.
- `RepairRecord`: Technician evidence, timestamp, part replacement logs, hash.
- `VerificationRecord`: Independent verifier identity, water flow proof URL, flow rate, GPS precision check, attestation signature.
- `FundingEscrow`: Milestone deposit amount, currency/token, conditions array, release status.
