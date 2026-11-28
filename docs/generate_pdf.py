import os
import subprocess
import shutil

html_content = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>FURMA — Full Technical Architecture, Backend, Frontend, Database & Data Specification</title>
<style>
  @page {
    size: A4 portrait;
    margin: 18mm 15mm 20mm 15mm;
    @bottom-right {
      content: counter(page);
      font-size: 9pt;
      font-family: system-ui, -apple-system, sans-serif;
      color: #716958;
    }
    @bottom-left {
      content: "FURMA — Proof of Restoration Platform";
      font-size: 8.5pt;
      font-family: system-ui, -apple-system, sans-serif;
      color: #8c826e;
    }
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #1c1813;
    background: #ffffff;
    line-height: 1.55;
    font-size: 10pt;
    margin: 0;
    padding: 0;
  }

  .cover {
    page-break-after: always;
    padding-top: 60px;
    text-align: center;
  }
  .cover-badge {
    display: inline-block;
    padding: 4px 12px;
    background: #edf6f4;
    border: 1px solid #8db5ab;
    color: #226b5d;
    font-weight: 600;
    font-size: 9pt;
    border-radius: 4px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    margin-bottom: 24px;
  }
  .cover h1 {
    font-size: 32pt;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin: 0 0 10px 0;
    color: #1a1712;
    font-family: "Georgia", serif;
  }
  .cover-subtitle {
    font-size: 14pt;
    color: #5e5444;
    margin: 0 0 35px 0;
    font-weight: 400;
    max-width: 600px;
    margin-left: auto;
    margin-right: auto;
  }
  .cover-meta {
    margin-top: 70px;
    border-top: 1px solid #e2ded5;
    padding-top: 25px;
    display: flex;
    justify-content: center;
    gap: 40px;
    font-size: 9pt;
    color: #716958;
  }

  h1, h2, h3, h4 {
    color: #1a1712;
    page-break-after: avoid;
    font-weight: 600;
  }
  h2 {
    font-size: 16pt;
    border-bottom: 1.5px solid #dcd7cd;
    padding-bottom: 5px;
    margin-top: 28px;
    margin-bottom: 12px;
    font-family: "Georgia", serif;
  }
  h3 {
    font-size: 12pt;
    margin-top: 18px;
    margin-bottom: 8px;
    color: #2b251c;
  }
  h4 {
    font-size: 10.5pt;
    margin-top: 12px;
    margin-bottom: 4px;
    color: #5e5444;
  }

  p {
    margin: 0 0 10px 0;
    text-align: justify;
  }

  ul, ol {
    margin: 0 0 12px 0;
    padding-left: 22px;
  }
  li {
    margin-bottom: 4px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    margin: 12px 0 16px 0;
    font-size: 8.8pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #dcd7cd;
    padding: 7px 10px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #f6f5f3;
    font-weight: 600;
    color: #2b251c;
  }
  tr:nth-child(even) td {
    background: #faf9f8;
  }

  pre, code {
    font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, Courier, monospace;
    font-size: 8.5pt;
  }
  code {
    background: #f3f1ec;
    padding: 1px 4px;
    border-radius: 3px;
    color: #226b5d;
  }
  pre {
    background: #f7f6f3;
    border: 1px solid #e2ded5;
    border-radius: 4px;
    padding: 10px 12px;
    margin: 10px 0 14px 0;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-all;
    page-break-inside: avoid;
    line-height: 1.4;
  }

  .box-callout {
    background: #f8f7f5;
    border-left: 4px solid #8db5ab;
    padding: 10px 14px;
    margin: 14px 0;
    border-radius: 0 4px 4px 0;
    page-break-inside: avoid;
  }
  .box-callout.warning {
    border-left-color: #c0924f;
    background: #fbf9f4;
  }
  .box-callout.security {
    border-left-color: #b33939;
    background: #fdf8f8;
  }

  .step-card {
    border: 1px solid #e2ded5;
    background: #ffffff;
    border-radius: 4px;
    padding: 10px 14px;
    margin-bottom: 12px;
    page-break-inside: avoid;
  }
  .step-header {
    display: flex;
    justify-content: space-between;
    font-weight: 600;
    margin-bottom: 6px;
    border-bottom: 1px dashed #e2ded5;
    padding-bottom: 4px;
  }
  .step-status {
    color: #226b5d;
    font-weight: 600;
  }

  .page-break {
    page-break-after: always;
  }
</style>
</head>
<body>

<!-- ================= COVER PAGE ================= -->
<div class="cover">
  <div class="cover-badge">Decentralized Public Infrastructure</div>
  <h1>FURMA</h1>
  <div class="cover-subtitle">
    Proof of Restoration Platform for Public Water Infrastructure<br>
    <strong>Full Technical Architecture, Backend, Frontend, Database & Data Specification</strong>
  </div>

  <div style="max-width: 550px; margin: 40px auto; background: #f6f5f3; border: 1px solid #e2ded5; border-radius: 6px; padding: 18px; text-align: left; font-size: 9pt;">
    <strong>Document Purpose:</strong><br>
    This master specification is prepared for end-to-end technical evaluation, architectural testing, code auditing, and benchmark analysis on AI systems (including Claude, GPT-4, and specialized research models). It contains complete data models, mathematical invariants, state machine logic, REST APIs, smart contracts, and geographic algorithms.
  </div>

  <div class="cover-meta">
    <div><strong>Target Territory:</strong> Ethiopia & Sub-Saharan Africa</div>
    <div><strong>Architecture:</strong> Zero-Trust Pay-for-Success Escrow</div>
    <div><strong>Blockchain:</strong> Solana Devnet / Anchor PDAs</div>
    <div><strong>Version:</strong> 2.4.0 (Production Verified)</div>
  </div>
</div>

<!-- ================= TABLE OF CONTENTS & EXECUTIVE SUMMARY ================= -->
<h2>1. Executive Summary & Problem Space</h2>
<p>
Across the Global South—and specifically in Ethiopia and the Horn of Africa—between <strong>30% and 40%</strong> of installed rural and peri-urban water points (deep boreholes, Afridev hand pumps, solar kiosks, and spring taps) are non-functional, broken, or completely abandoned within 24 months of commissioning. Traditional international development aid models suffer from a fundamental structural flaw: they fund the <em>initial installation</em> of assets, but completely lack capital allocation, transparent governance, and verified incentives for <em>ongoing repair, maintenance, and sustained operation</em>.
</p>
<p>
<strong>FURMA</strong> radically resolves this failure mode by shifting public infrastructure finance from unverified inputs to verified outcomes:
</p>
<ul>
  <li><strong>Pay-for-Success Milestone Escrow:</strong> Donor and government funds are deposited into conditional Program-Derived Address (PDA) escrow vaults on Solana Devnet.</li>
  <li><strong>Zero-Trust Field Verification:</strong> Escrow capital unlocks and disburses to contractors <em>only</em> after an independent certified third-party physical inspection proves on-site that water is flowing from the tap.</li>
  <li><strong>Cryptographic Evidence Anchor:</strong> SHA-256 digests of before/after repair photos and unedited 60-second video footage of flowing water are committed permanently to immutable ledger state.</li>
  <li><strong>Anti-Collusion Governance:</strong> Rigid mathematical invariants prevent technicians from verifying their own claims, stop managing institutions from validating their own assets, and automatically lock disbursements upon open community disputes.</li>
</ul>

<div class="box-callout">
  <strong>Core Platform Axiom:</strong> No verified continuous water flow = zero capital disbursement. Public water infrastructure is maintained through cryptographic accountability.
</div>

<!-- ================= SYSTEM ARCHITECTURE ================= -->
<div class="page-break"></div>
<h2>2. Complete System Architecture & Topology</h2>

<pre>
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       PHYSICAL FIELD ACTORS                                     │
│  Citizens (Beneficiaries) · Certified Technicians · Water Boards (Institutions) · Verifiers · Funders │
└────────────────────────────────────────────────┬────────────────────────────────────────────────┘
                                                 │ HTTPS / TLS 1.3
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                             FRONTEND APPLICATION (React 19 + TypeScript)                         │
│  - Mobile-First Android Container (Capacitor 8 Camera & Geolocation APIs)                      │
│  - 4-Language Bidirectional Isolation Engine (English, Arabic RTL, Afaan Oromoo, Amharic)       │
│  - Dual-Theme System (Dark Earth Basalt & Refined Soft Warm Off-White Light Mode)              │
│  - Leaflet Map: Ethiopia Geographic Discovery (Multi-source UN OCHA COD-AB + OSM)              │
│  - Role Portals: /citizen, /institution, /technician, /verifier, /funder, /settings             │
└────────────────────────────────────────────────┬────────────────────────────────────────────────┘
                                                 │ REST / JSON (JWT Bearer Auth)
                                                 ▼
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                 BACKEND API ENGINE (Node.js + Express)                          │
│  - Auth & RBAC Security Guard: Cryptographic role binding (Citizen, Inst, Tech, Verifier, Funder)│
│  - Incident Lifecycle State Machine: Strict, non-bypassable sequential transitions              │
│  - Anti-Collusion Enforcement Engine: Enforces actor isolation invariants (403 Forbidden)       │
│  - Media Processing Pipeline: SHA-256 evidence hashing before chain commit                     │
│  - Geographic Query Engine: Reverse geocoding & multi-tier administrative exception resolver    │
└──────────────────┬─────────────────────────────┼──────────────────────────────┬─────────────────┘
                   │                             │                              │
                   ▼                             ▼                              ▼
┌───────────────────────────────┐ ┌──────────────────────────────┐ ┌───────────────────────────────┐
│     POSTGRESQL (Prisma ORM)   │ │      DISTRIBUTED BLOB S3     │ │     SOLANA DEVNET + ANCHOR    │
│  - Users, Role Credentials    │ │  - Citizen breakdown photos  │ │  - Incident Registry PDA     │
│  - WaterPoints & Admin Tiers  │ │  - Parts replaced receipts   │ │  - Conditional Escrow Vault  │
│  - Incident Lifecycle Tickets │ │  - 60s Flowing water video   │ │  - Verifier Attestation PDA  │
│  - Append-Only Audit Trail    │ │  - Offline GPS track logs    │ │  - Multi-sig Milestone Settle│
└───────────────────────────────┘ └──────────────────────────────┘ └───────────────────────────────┘
</pre>

<!-- ================= ACTOR MATRIX & RBAC ================= -->
<h2>3. Zero-Trust Actor Matrix & Operational Boundaries</h2>
<table>
  <thead>
    <tr>
      <th>Actor</th>
      <th>System Role</th>
      <th>Operational Scope & Responsibilities</th>
      <th>Strict Invariants & Prohibitions</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Citizen</strong></td>
      <td><code>CITIZEN</code></td>
      <td>Reports broken water infrastructure with GPS coordinates, photos, and optional National FAN ID. Corroborates community claims. Submits direct disputes.</td>
      <td><strong>Cannot</strong> mark an incident repaired, cannot verify restoration, cannot release funds.</td>
    </tr>
    <tr>
      <td><strong>Institution</strong></td>
      <td><code>INSTITUTION</code></td>
      <td>Woreda Water Desk / Regional Water Bureau. Acknowledges formal SLA responsibility by legal entity name. Dispatches certified technicians.</td>
      <td><strong>Cannot</strong> verify own managed assets. <strong>Cannot</strong> disburse escrow directly to own treasury.</td>
    </tr>
    <tr>
      <td><strong>Technician</strong></td>
      <td><code>TECHNICIAN</code></td>
      <td>Certified pump mechanic. Accepts work orders, replaces physical hardware (leather seals, pipes, solar inverters), logs parts, submits repair claim.</td>
      <td><strong>Cannot</strong> verify own repair claim (Anti-Collusion Invariant A: Returns 403 Forbidden).</td>
    </tr>
    <tr>
      <td><strong>Verifier</strong></td>
      <td><code>VERIFIER</code></td>
      <td>Accredited third-party inspector (e.g. WaterWitness, community water committee auditor). Conducts on-site flow tests, records 60s water flow video.</td>
      <td>Must <strong>NOT</strong> be the technician or managing institution. Must confirm water flow &gt; 0 L/min.</td>
    </tr>
    <tr>
      <td><strong>Funder</strong></td>
      <td><code>FUNDER</code></td>
      <td>Donors, NGOs, UNICEF, development banks. Deposits milestone escrow funding pools and specifies conditional disbursement rules.</td>
      <td>Funds disburse <strong>ONLY</strong> if: <code>repairClaim == true</code>, <code>verified == true</code>, and <code>openDisputes == 0</code>.</td>
    </tr>
  </tbody>
</table>

<!-- ================= SECURITY INVARIANTS ================= -->
<div class="page-break"></div>
<h2>4. Mathematical Security & Verification Invariants</h2>
<p>
The core integrity of the FURMA protocol relies on four non-negotiable security invariants implemented across both backend middleware and on-chain Anchor smart contracts:
</p>

<h3>Invariant 1: Self-Verification Prohibition (Anti-Collusion A)</h3>
<div class="box-callout security">
  $$\forall i \in \text{Incidents}, \quad \text{verifierId}(i) \neq \text{technicianId}(i)$$
  <strong>Rule:</strong> The technician assigned to physically repair a water point is strictly barred from submitting a verification attestation. Attempted calls to <code>POST /api/v1/verification/:id/verify</code> by the assigned technician immediately reject with <strong>HTTP 403 Forbidden</strong>.
</div>

<h3>Invariant 2: Institutional Conflict of Interest Prohibition (Anti-Collusion B)</h3>
<div class="box-callout security">
  $$\forall i \in \text{Incidents}, \quad \text{verifierId}(i) \neq \text{managingInstitutionId}(i)$$
  <strong>Rule:</strong> The municipal or regional water board managing a water asset cannot act as the independent auditor. Prevents bureaucratic self-certification of broken public works. Violations reject with <strong>HTTP 403 Forbidden</strong>.
</div>

<h3>Invariant 3: Milestone Escrow Disbursement Lock</h3>
<div class="box-callout warning">
  $$\text{DisburseEscrow}(e) \iff (\text{status}(i) = \text{VERIFIED}) \land (\text{isRestored}(i) = \text{true}) \land (\text{flowRate}(i) > 0) \land (\text{disputeCount}(i) = 0)$$
  <strong>Rule:</strong> If an incident is marked <code>DISPUTED</code>, or if the measured flow rate is 0.0 L/min, any call to <code>POST /api/v1/funding/escrow/:id/release</code> is strictly blocked, returning <strong>HTTP 400 Bad Request</strong> with <code>Funding Release Blocked</code>.
</div>

<h3>Invariant 4: Cryptographic Proof-of-Water Verification Standard</h3>
<p>
A restoration claim cannot be approved based on static photos alone. The platform enforces the <strong>Proof-of-Water Standard</strong>:
</p>
<ol>
  <li><strong>Continuous Flowing Video:</strong> An unedited 60-second video of continuous water pouring from the pump spout into a measuring container.</li>
  <li><strong>Volumetric Flow Measurement:</strong> Calibrated flow rate logging in Liters per Minute (minimum acceptable threshold: $\ge 10.0\text{ L/min}$ for mechanical hand pumps).</li>
  <li><strong>On-Site Geofence Proximity:</strong> GPS coordinates of the verifier's mobile device must match the registered coordinates of the water point within a 100-meter radius:
    $$\Delta d = \text{Haversine}(\text{coord}_{\text{verifier}}, \text{coord}_{\text{waterPoint}}) \le 100\text{ meters}$$
  </li>
  <li><strong>SHA-256 Immutability:</strong> The raw binary hash of the verification media is computed and anchored on-chain:
    $$\text{hash}_{\text{evidence}} = \text{SHA256}(\text{bytes}_{\text{video}})$$
  </li>
</ol>

<!-- ================= INCIDENT LIFECYCLE ================= -->
<div class="page-break"></div>
<h2>5. Non-Bypassable Incident Lifecycle State Machine</h2>
<p>
Incidents move through eight sequential lifecycle stages. Skipping stages or altering sequence is rejected by backend state validation.
</p>

<div class="step-card">
  <div class="step-header">
    <span>Stage 1: Citizen Breakdown Signal</span>
    <span class="step-status">Status: REPORTED</span>
  </div>
  <p>Citizen encounters a non-functional water point. Submits breakdown category (<code>PUMP_FAILURE</code>, <code>PIPE_BURST</code>, <code>CONTAMINATION</code>, <code>ELECTRICAL</code>), description, photo evidence, and GPS coordinates.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 2: Community Corroboration</span>
    <span class="step-status">Status: CORROBORATED</span>
  </div>
  <p>Neighbors and local community residents corroborate the breakdown through their mobile devices, confirming zero water flow and preventing false alarms.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 3: Institutional Responsibility Acceptance</span>
    <span class="step-status">Status: ACCEPTED</span>
  </div>
  <p>The Woreda Water Desk or regional utility formally assumes SLA maintenance ownership by legal entity name, entering a binding commitment on the public ledger.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 4: Certified Technician Dispatch</span>
    <span class="step-status">Status: ASSIGNED</span>
  </div>
  <p>Institution issues a digital work order to a certified technician with hardware specifications (e.g. Afridev, India Mark II, Solar Inverter) and replacement parts budget.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 5: Physical Hardware Repair Claim</span>
    <span class="step-status">Status: REPAIR_CLAIMED</span>
  </div>
  <p>Technician replaces worn parts (e.g. leather seals, cylinder bobbins, riser mains), uploads replaced parts receipts and before/after photos. Backend computes SHA-256 evidence digest.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 6A: Physical Restoration Confirmed (Happy Path)</span>
    <span class="step-status">Status: VERIFIED</span>
  </div>
  <p>Independent verifier travels on-site, records 60-second video of flowing water, measures flow rate ($\ge 10\text{ L/min}$), and submits signed verification attestation.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 6B: Zero Output / Hardware Failure Persistent (Dispute Path)</span>
    <span class="step-status" style="color: #c0924f;">Status: DISPUTED</span>
  </div>
  <p>If inspection reveals tap remains dry (flow rate = 0.0 L/min), or if community members file contest within dispute window, incident status transitions to <code>DISPUTED</code>. Milestone escrow locks instantly.</p>
</div>

<div class="step-card">
  <div class="step-header">
    <span>Stage 7: Milestone Escrow Disbursement & Closure</span>
    <span class="step-status">Status: CLOSED</span>
  </div>
  <p>On-chain Anchor smart contract verifies all criteria: repair claim present, third-party attestation verified, 0 disputes. Escrow vault releases payment to contractor and closes ticket.</p>
</div>

<!-- ================= BACKEND REST API DATA SPECIFICATION ================= -->
<div class="page-break"></div>
<h2>6. Backend REST API Endpoints & Data Schemas</h2>
<p>
The backend is built in Node.js / Express with TypeScript. All endpoints consume and produce JSON.
</p>

<h3>Endpoint 1: User Authentication & Role Token Issuance</h3>
<pre>
POST /api/v1/auth/login
Content-Type: application/json

Request Body:
{
  "email": "chala@ambo.et",
  "password": "WaterPass2026!"
}

Response (200 OK):
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "usr-citizen-01",
    "email": "chala@ambo.et",
    "role": "CITIZEN",
    "organization": "Ambo Community Water Association",
    "solanaPubkey": "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R"
  }
}
</pre>

<h3>Endpoint 2: Citizen Incident Breakdown Reporting</h3>
<pre>
POST /api/v1/incidents
Authorization: Bearer &lt;token&gt;

Request Body:
{
  "waterPointId": "wp-am-01",
  "waterPointCode": "WP-ETH-AM-002",
  "waterPointName": "Ambo Kebele 02 Community Well",
  "description": "Pump cylinder leaking and handle has completely detached.",
  "breakageCategory": "PUMP_FAILURE",
  "evidenceMediaUrls": ["/assets/evidence/broken-handle.jpg"],
  "reporterFullName": "Chala Bekele",
  "reporterPhone": "+251911223344",
  "reporterFanId": "FAN-ETH-9821-4321"
}

Response (201 Created):
{
  "success": true,
  "data": {
    "id": "inc-1795697458408",
    "waterPointId": "wp-am-01",
    "status": "REPORTED",
    "breakageCategory": "PUMP_FAILURE",
    "createdAt": "2026-11-26T12:00:00.000Z"
  }
}
</pre>

<h3>Endpoint 3: Community Breakdown Corroboration</h3>
<pre>
POST /api/v1/incidents/:id/corroborate
Authorization: Bearer &lt;token&gt;

Request Body:
{
  "notes": "Neighbor resident confirms water flow is 0."
}

Response (200 OK):
{
  "success": true,
  "status": "CORROBORATED",
  "corroborationCount": 3
}
</pre>

<h3>Endpoint 4: Institutional SLA Acceptance</h3>
<pre>
PATCH /api/v1/incidents/:id/accept
Authorization: Bearer &lt;institution_token&gt;

Request Body:
{
  "institutionName": "Ambo Water & Energy Bureau"
}

Response (200 OK):
{
  "success": true,
  "status": "ACCEPTED",
  "acceptedBy": "Ambo Water & Energy Bureau",
  "acceptedAt": "2026-11-26T12:05:00.000Z"
}
</pre>

<h3>Endpoint 5: Certified Technician Work Order Dispatch</h3>
<pre>
PATCH /api/v1/incidents/:id/assign
Authorization: Bearer &lt;institution_token&gt;

Request Body:
{
  "technicianId": "usr-tech-01",
  "technicianName": "Desta Alemayehu (Certified Pump Tech)"
}

Response (200 OK):
{
  "success": true,
  "status": "ASSIGNED",
  "assignedTechnician": "Desta Alemayehu",
  "assignedAt": "2026-11-26T12:08:00.000Z"
}
</pre>

<h3>Endpoint 6: Technician Repair Claim & SHA-256 Digest</h3>
<pre>
POST /api/v1/repairs
Authorization: Bearer &lt;technician_token&gt;

Request Body:
{
  "incidentId": "inc-1795697458408",
  "workDescription": "Replaced leather cup seal and welded handle arm.",
  "partsReplaced": ["Afridev U-Seal 63.5mm", "Fulcrum Bobbin"],
  "evidenceMediaUrls": ["/assets/evidence/repaired-cylinder.jpg"]
}

Response (201 Created):
{
  "success": true,
  "status": "REPAIR_CLAIMED",
  "repairEvidence": {
    "workDescription": "Replaced leather cup seal and welded handle arm.",
    "partsReplaced": ["Afridev U-Seal 63.5mm", "Fulcrum Bobbin"],
    "evidenceHashSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "submittedAt": "2026-11-26T12:15:00.000Z"
  }
}
</pre>

<div class="page-break"></div>
<h3>Endpoint 7: Independent Physical Verification Attestation</h3>
<pre>
POST /api/v1/verification/:id/verify
Authorization: Bearer &lt;verifier_token&gt;

Request Body (Successful Restoration):
{
  "isRestored": true,
  "waterFlowVideoUrl": "/assets/evidence/continuous-flow-60s.mp4",
  "flowRateLitersPerMin": 15.2,
  "verifierLatitude": 8.9806,
  "verifierLongitude": 37.8532,
  "notes": "Continuous clear stream confirmed on-site. Flow rate measured 15.2 L/min."
}

Response (200 OK):
{
  "success": true,
  "status": "VERIFIED",
  "verification": {
    "isRestored": true,
    "flowRateLitersPerMin": 15.2,
    "verifiedAt": "2026-11-26T12:20:00.000Z",
    "verifierId": "usr-verifier-01"
  }
}
</pre>

<h3>Endpoint 8: Conditional Milestone Escrow Release</h3>
<pre>
POST /api/v1/funding/escrow/:escrowId/release
Authorization: Bearer &lt;funder_token&gt;

Response (200 OK):
{
  "success": true,
  "escrow": {
    "id": "esc-inc-1795697458408",
    "amountSol": 25.0,
    "status": "RELEASED",
    "transactionSignature": "5VERn8YXJq4wQ1PzV8..."
  },
  "incident": {
    "id": "inc-1795697458408",
    "status": "CLOSED"
  }
}
</pre>

<h3>Endpoint 9: Community Contest / Dispute Trigger</h3>
<pre>
POST /api/v1/incidents/:id/dispute
Authorization: Bearer &lt;citizen_token&gt;

Request Body:
{
  "notes": "Community resident confirmed water is still not flowing from the tap."
}

Response (200 OK):
{
  "success": true,
  "status": "DISPUTED",
  "disputeNotes": "Community resident confirmed water is still not flowing from the tap."
}
</pre>

<!-- ================= DATABASE ARCHITECTURE ================= -->
<div class="page-break"></div>
<h2>7. Database Architecture & Relational Schema (PostgreSQL)</h2>

<pre>
┌─────────────────────────────────┐           ┌─────────────────────────────────┐
│              User               │           │           WaterPoint            │
├─────────────────────────────────┤           ├─────────────────────────────────┤
│ id: String (PK)                 │           │ id: String (PK)                 │
│ email: String (Unique)          │           │ code: String (Unique)           │
│ role: Enum (CITIZEN..FUNDER)    │           │ name: String                    │
│ organization: String?           │           │ latitude: Float                 │
│ solanaPubkey: String            │           │ longitude: Float                │
│ createdAt: DateTime             │           │ region: String                  │
└───────────────┬─────────────────┘           │ zone: String?                   │
                │ 1                           │ woreda: String                  │
                │                             │ kebele: String                  │
                │ *                           │ hardwareType: Enum              │
┌───────────────▼─────────────────┐           │ status: Enum                    │
│            Incident             │           └───────────────┬─────────────────┘
├─────────────────────────────────┤                           │ 1
│ id: String (PK)                 ├───────────────────────────┘
│ waterPointId: String (FK)       │ *
│ status: Enum (REPORTED..CLOSED) │
│ description: String             │           ┌─────────────────────────────────┐
│ breakageCategory: Enum          │           │          RepairRecord           │
│ reporterId: String (FK)         │           ├─────────────────────────────────┤
│ pdaAddress: String?             │           │ id: String (PK)                 │
│ createdAt: DateTime             │ 1       1 │ incidentId: String (FK)         │
└───────┬───────────────┬─────────┴───────────┤ technicianId: String (FK)       │
        │ 1             │ 1                   │ workDescription: String         │
        │               │                     │ partsReplaced: String[]         │
        │ 1             │ 1                   │ evidenceHashSha256: String      │
┌───────▼───────────┐ ┌─▼───────────────────┐ │ submittedAt: DateTime           │
│VerificationRecord │ │     EscrowPool      │ └─────────────────────────────────┘
├───────────────────┤ ├─────────────────────┤
│ id: String (PK)   │ │ id: String (PK)     │ ┌─────────────────────────────────┐
│ incidentId: String│ │ incidentId: String  │ │          AuditRecord            │
│ verifierId: String│ │ funderName: String  │ ├─────────────────────────────────┤
│ isRestored: Bool  │ │ amountSol: Float    │ │ id: String (PK)                 │
│ videoUrl: String  │ │ status: Enum        │ │ incidentId: String (FK)         │
│ flowRate: Float   │ │ pdaAddress: String  │ │ actorId: String (FK)            │
│ verifierLat: Float│ │ conditions: Json    │ │ action: String                  │
│ verifierLng: Float│ │ releasedAt: Date?   │ │ previousStatus: String          │
│ verifiedAt: Date  │ └─────────────────────┘ │ newStatus: String               │
└───────────────────┘                         │ timestamp: DateTime             │
                                              └─────────────────────────────────┘
</pre>

<!-- ================= SOLANA & ANCHOR ================= -->
<div class="page-break"></div>
<h2>8. Solana Devnet & Anchor Smart Contract Specification</h2>
<p>
The on-chain protocol enforces permanent tamper-evidence and financial escrow via Program-Derived Addresses (PDAs).
</p>

<h3>PDA Derivation Seeds</h3>
<ul>
  <li><strong>Incident Registry PDA:</strong> <code>seeds = [b"incident", incident_id.as_bytes()]</code></li>
  <li><strong>Milestone Escrow Vault PDA:</strong> <code>seeds = [b"escrow", incident_id.as_bytes()]</code></li>
  <li><strong>Verifier Attestation PDA:</strong> <code>seeds = [b"attestation", incident_id.as_bytes(), verifier.key().as_ref()]</code></li>
</ul>

<h3>Anchor Rust Program Structs (Excerpt)</h3>
<pre>
#[account]
pub struct IncidentAccount {
    pub incident_id: String,          // 32 bytes
    pub water_point_id: String,       // 32 bytes
    pub reporter: Pubkey,             // 32 bytes
    pub institution: Pubkey,          // 32 bytes
    pub assigned_technician: Pubkey,  // 32 bytes
    pub status: IncidentStatus,       // 1 byte
    pub repair_evidence_hash: [u8; 32], // 32 bytes SHA-256
    pub flow_rate_milliliters: u32,   // 4 bytes
    pub created_at: i64,              // 8 bytes
}

#[account]
pub struct EscrowVaultAccount {
    pub incident_id: String,          // 32 bytes
    pub funder: Pubkey,               // 32 bytes
    pub amount_lamports: u64,         // 8 bytes
    pub is_released: bool,            // 1 byte
    pub is_disputed: bool,            // 1 byte
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, Eq)]
pub enum IncidentStatus {
    Reported,
    Accepted,
    Assigned,
    RepairClaimed,
    Verified,
    Disputed,
    Closed,
}

// Invariant: Release capital strictly on verified third-party attestation
pub fn release_milestone_escrow(ctx: Context&lt;ReleaseEscrow&gt;) -> Result&lt;()&gt; {
    let incident = &ctx.accounts.incident_account;
    let escrow = &mut ctx.accounts.escrow_vault_account;

    require!(incident.status == IncidentStatus::Verified, ErrorCode::IncidentNotVerified);
    require!(!escrow.is_disputed, ErrorCode::EscrowDisputed);
    require!(incident.flow_rate_milliliters &gt;= 10000, ErrorCode::InsufficientFlowRate);
    require!(!escrow.is_released, ErrorCode::AlreadyReleased);

    // Transfer SOL from PDA vault to Technician and Managing Bureau
    **escrow.to_account_info().try_borrow_mut_lamports()? -= escrow.amount_lamports;
    **ctx.accounts.contractor_payout.try_borrow_mut_lamports()? += escrow.amount_lamports;

    escrow.is_released = true;
    Ok(())
}
</pre>

<!-- ================= GEOGRAPHIC INTELLIGENCE ================= -->
<div class="page-break"></div>
<h2>9. Ethiopia-Wide Geographic Discovery Engine</h2>
<p>
FURMA incorporates a specialized geographic discovery system built for the complex administrative landscape of Ethiopia:
</p>

<h3>6-Tier Administrative Hierarchy</h3>
<pre>
Country (Ethiopia)
  └── Region / Regional State / Chartered City (e.g., Oromia, Amhara, Addis Ababa)
        └── Zone / Special Zone / Sub-city (e.g., West Shewa, Kirkos)
              └── Woreda (District) (e.g., Ambo Woreda, Guder)
                    └── Kebele (Neighborhood / Peasant Association) (e.g., Kebele 02)
                          └── Village / Locality / Sub-kebele (e.g., Kuto Locality)
</pre>

<h3>Administrative Exceptions Gracefully Handled</h3>
<ul>
  <li><strong>Chartered Cities:</strong> Addis Ababa and Dire Dawa bypass the standard Zone level. Structures branch directly from City &rarr; Sub-city (Kifle Ketema) &rarr; Woreda.</li>
  <li><strong>Special Woredas:</strong> Several administrative entities report directly to Regional Governments with zero Zone layer. The schema marks <code>zone: null</code> without crashing validation.</li>
  <li><strong>Multi-Source Attribution:</strong> Integrated datasets from UN OCHA / HDX COD-AB (administrative polygons), OpenStreetMap (water bodies, mountain peaks, roads, clinics, schools), and Woreda Water Desks.</li>
  <li><strong>Radius Proximity Filtering:</strong> Rapid haversine spherical distance indexing enabling instant query slices: 5 km (walking radius), 15 km (commuter radius), 50 km (woreda maintenance catchment), and National.</li>
</ul>

<!-- ================= FRONTEND & MOBILE ARCHITECTURE ================= -->
<h2>10. Frontend & Mobile-First Android Implementation</h2>
<ul>
  <li><strong>Capacitor Android Integration:</strong> Native bridge to device hardware via <code>@capacitor/camera</code> (high-resolution field photo evidence) and <code>@capacitor/geolocation</code> (exact GPS coordinates).</li>
  <li><strong>Android System UI Adaptation:</strong> Configured with <code>viewport-fit=cover</code> and <code>interactive-widget=resizes-content</code> ensuring virtual keyboards do not obscure inputs or submit buttons. Environment safe areas (<code>env(safe-area-inset-top)</code>, <code>env(safe-area-inset-bottom)</code>) isolate system navigation gesture bars.</li>
  <li><strong>Material Design Touch Targets:</strong> Touch controls enforce minimum $\ge 48\text{dp}$ dimensions with active tap feedback and zero 300ms mobile tap latency.</li>
  <li><strong>Sticky Mobile Navigation:</strong> Screen dimensions $\le 768\text{px}$ present a fixed bottom navigation bar with 4 core destinations: Overview, Map, Citizen Reporting, and Settings.</li>
</ul>

<!-- ================= LOCALIZATION & ACCESSIBILITY ================= -->
<div class="page-break"></div>
<h2>11. Multilingual Localization & Arabic RTL Architecture</h2>
<p>
FURMA implements an uncompromising <strong>Zero Mixed-Language Invariant</strong> across 4 languages:
</p>
<ol>
  <li><strong>English (en):</strong> International donor and research coordination.</li>
  <li><strong>العربية — Arabic (ar):</strong> Full Right-to-Left (RTL) layout with mirrored navigation, mirrored timeline steps, and natural flex orientation.</li>
  <li><strong>Afaan Oromoo (om):</strong> Latin-based Qubee script, native Oromia regional state language.</li>
  <li><strong>አማርኛ — Amharic (am):</strong> Ethiopic Ge'ez script, federal working language.</li>
</ol>
<div class="box-callout">
  <strong>Bidirectional Isolation:</strong> LTR data formats (Solana Devnet transaction IDs, SHA-256 hashes, Ethiopian phone numbers <code>+251 9...</code>, National FAN IDs, and decimal coordinates) are encapsulated with <code>direction: ltr; unicode-bidi: embed;</code> to prevent number reversal bugs in Arabic mode.
</div>

<!-- ================= DUAL THEME ENGINE ================= -->
<h2>12. Dual-Theme Engine (Dark Earth & Soft Warm Light Mode)</h2>
<table>
  <thead>
    <tr>
      <th>Component</th>
      <th>Dark Mode (Default)</th>
      <th>Light Mode (Refined)</th>
      <th>Aesthetic Purpose</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Canvas Ground</strong></td>
      <td><code>#1a1712</code> (Basalt)</td>
      <td><code>#f6f5f3</code> (Warm Off-White)</td>
      <td>Eliminates harsh white brightness while remaining clean and modern.</td>
    </tr>
    <tr>
      <td><strong>Surfaces & Cards</strong></td>
      <td><code>#2b251c</code> (Warm Earth)</td>
      <td><code>#ffffff</code> (Pure White)</td>
      <td>Cards are slightly distinguishable with crisp readability.</td>
    </tr>
    <tr>
      <td><strong>Borders</strong></td>
      <td><code>#3a3225</code> (Natural Clay)</td>
      <td><code>#e2ded5</code> (Subtle Stone)</td>
      <td>Fine boundaries without aggressive visual distraction.</td>
    </tr>
    <tr>
      <td><strong>Typography Ink</strong></td>
      <td><code>#efe8d6</code> (Ivory)</td>
      <td><code>#1c1813</code> (Dark Basalt)</td>
      <td>Exceeds WCAG AAA contrast ratio (&gt; 14:1) for optimal readability.</td>
    </tr>
    <tr>
      <td><strong>Hero Header</strong></td>
      <td>Cinematic Video + Dark Overlays</td>
      <td>Clean Radial Gradient (#eae7e0)</td>
      <td>Zero video bleed, zero background blur smudges.</td>
    </tr>
    <tr>
      <td><strong>Card Depth</strong></td>
      <td><code>0 4px 14px rgba(0,0,0,0.5)</code></td>
      <td><code>0 2px 8px rgba(28,24,19,0.05)</code></td>
      <td>Subtle natural multi-layer shadow.</td>
    </tr>
  </tbody>
</table>

<!-- ================= VERIFICATION SUITE ================= -->
<h2>13. Automated 13-Test Verification Suite</h2>
<p>
The backend test harness (<code>workflow.test.ts</code>) rigorously asserts all system invariants before any deployment:
</p>
<table>
  <thead>
    <tr>
      <th>#</th>
      <th>Test Case</th>
      <th>Method & Route</th>
      <th>Expected Verification Assertion</th>
    </tr>
  </thead>
  <tbody>
    <tr><td>1</td><td>Health Check</td><td><code>GET /health</code></td><td>HTTP 200 OK, service healthy</td></tr>
    <tr><td>2</td><td>Citizen Authentication</td><td><code>POST /api/v1/auth/login</code></td><td>HTTP 200 OK, JWT Bearer token returned</td></tr>
    <tr><td>3</td><td>Breakdown Reporting</td><td><code>POST /api/v1/incidents</code></td><td>HTTP 201 Created, Status = <code>REPORTED</code></td></tr>
    <tr><td>4</td><td>Crowd Corroboration</td><td><code>POST /api/v1/incidents/:id/corroborate</code></td><td>HTTP 200 OK, Status = <code>CORROBORATED</code></td></tr>
    <tr><td>5</td><td>SLA Acceptance</td><td><code>PATCH /api/v1/incidents/:id/accept</code></td><td>HTTP 200 OK, Status = <code>ACCEPTED</code></td></tr>
    <tr><td>6</td><td>Technician Dispatch</td><td><code>PATCH /api/v1/incidents/:id/assign</code></td><td>HTTP 200 OK, Status = <code>ASSIGNED</code></td></tr>
    <tr><td>7</td><td>Repair Claim & SHA-256</td><td><code>POST /api/v1/repairs</code></td><td>HTTP 201 Created, Status = <code>REPAIR_CLAIMED</code></td></tr>
    <tr><td>8</td><td>Anti-Collusion Invariant A</td><td><code>POST /api/v1/verification/:id/verify</code></td><td>HTTP 403 Forbidden (Tech self-verify blocked)</td></tr>
    <tr><td>9</td><td>Anti-Collusion Invariant B</td><td><code>POST /api/v1/verification/:id/verify</code></td><td>HTTP 403 Forbidden (Institution self-verify blocked)</td></tr>
    <tr><td>10</td><td>Independent Flow Verification</td><td><code>POST /api/v1/verification/:id/verify</code></td><td>HTTP 200 OK, Status = <code>VERIFIED</code></td></tr>
    <tr><td>11</td><td>Milestone Escrow Disbursement</td><td><code>POST /api/v1/funding/escrow/:id/release</code></td><td>HTTP 200 OK, Status = <code>CLOSED</code></td></tr>
    <tr><td>12</td><td>Dry Tap / Dispute Logging</td><td><code>POST /api/v1/verification/:id/verify</code></td><td>HTTP 200 OK, Status = <code>DISPUTED</code></td></tr>
    <tr><td>13</td><td>Escrow Lock on Dispute</td><td><code>POST /api/v1/funding/escrow/:id/release</code></td><td>HTTP 400 Bad Request (Disbursement locked)</td></tr>
  </tbody>
</table>

<div style="margin-top: 40px; text-align: center; border-top: 1px solid #dcd7cd; padding-top: 20px; font-size: 8.5pt; color: #716958;">
  <strong>FURMA Technical Architecture Specification</strong> • Certified for Claude AI & Multi-Agent Verification Testing
</div>

</body>
</html>
"""

html_path = r"C:\Users\Administrator\Desktop\FURMA\docs\FURMA_Full_Technical_Specification.html"
with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"HTML generated at: {html_path}")

# Run headless Edge to print PDF
edge_exe = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(edge_exe):
    edge_exe = r"C:\Program Files\Google\Chrome\Application\chrome.exe"

desktop_pdf = r"C:\Users\Administrator\Desktop\FURMA_Full_Technical_Architecture_and_Data_Specification.pdf"
docs_pdf = r"C:\Users\Administrator\Desktop\FURMA\docs\FURMA_Full_Technical_Architecture_and_Data_Specification.pdf"

cmd = [
    edge_exe,
    "--headless",
    "--disable-gpu",
    "--run-all-compositor-stages-before-draw",
    f"--print-to-pdf={desktop_pdf}",
    html_path
]

print("Compiling PDF...")
res = subprocess.run(cmd, capture_output=True, text=True)
print("Exit code:", res.returncode)

if os.path.exists(desktop_pdf):
    shutil.copy2(desktop_pdf, docs_pdf)
    size_kb = os.path.getsize(desktop_pdf) / 1024
    print(f"Success! PDF created at:\n1. {desktop_pdf} ({size_kb:.1f} KB)\n2. {docs_pdf}")
else:
    print("PDF generation failed.")
