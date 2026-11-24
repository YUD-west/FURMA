# FURMA REST API Documentation

Base URL: `/api/v1`

## Authentication (`/auth`)
- `POST /auth/register` — Register a user with an initial role (`CITIZEN`, `TECHNICIAN`, `INSTITUTION`, `VERIFIER`, `FUNDER`).
- `POST /auth/login` — Authenticate and receive a JWT Bearer token.
- `GET /auth/me` — Retrieve current authenticated user profile & public key.

## Water Points (`/water-points`)
- `GET /water-points` — List water points (supports geo-bounding box, status filter).
- `GET /water-points/:id` — Detailed water point specifications, maintenance history, and health score.
- `POST /water-points` — Register a new community water point (Institution or Administrator).

## Incidents (`/incidents`)
- `GET /incidents` — Query incidents by status, region, or water point.
- `POST /incidents` — Citizen reports a breakdown with photos and GPS.
- `POST /incidents/:id/corroborate` — Community members corroborate an open report.
- `PATCH /incidents/:id/accept` — Institution formally assumes responsibility.
- `PATCH /incidents/:id/assign` — Institution assigns technician.

## Repairs (`/repairs`)
- `GET /repairs/:incidentId` — Fetch repair log and technician claim.
- `POST /repairs` — Technician submits repair claim, photos, and parts replaced.

## Verification (`/verification`)
- `GET /verification/pending` — List incidents awaiting independent verification.
- `POST /verification/:incidentId/verify` — Submit independent proof of restoration (water flowing video, timestamp, flow rate, GPS match).
- `POST /verification/:incidentId/dispute` — Verifier disputes repair (water not flowing / substandard).

## Funding & Escrow (`/funding`)
- `GET /funding/pools` — List active funding pools and regional allocations.
- `POST /funding/escrow` — Funder deposits funds into conditional milestone escrow.
- `POST /funding/escrow/:id/release` — Trigger milestone release upon verified restoration.
