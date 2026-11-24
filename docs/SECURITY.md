# FURMA Security & Anti-Collusion Model

## Core Security Invariants

### 1. Separation of Duties (Anti-Collusion Rule)
- An actor **CANNOT** verify their own work:
  - An **Independent Verifier** cannot be the technician assigned to the repair.
  - An **Independent Verifier** cannot belong to the responsible institution managing the water point.
  - A **Technician** cannot close or certify an incident.
  - An **Institution** cannot release escrow funds to itself without third-party proof.
- On-chain checks in the Solana Anchor smart contract enforce:
  ```rust
  require!(
      ctx.accounts.verifier.key() != incident.technician,
      FurmaError::VerifierCannotBeTechnician
  );
  require!(
      ctx.accounts.verifier.key() != incident.institution,
      FurmaError::VerifierCannotBeInstitution
  );
  ```

### 2. Proof of Physical Restoration
- Independent verifiers must submit verifiable proof:
  - Time-stamped, geolocated video of flowing water.
  - Device GPS coordinates must fall within a 50-meter threshold of the water point coordinates stored on-chain.
  - SHA-256 hash of media evidence is committed on-chain.

### 3. Escrow Security & Dispute Resolution
- Milestone funds are locked in Anchor program-derived addresses (PDAs).
- Only an authorized multi-sig or verified state transition allows disbursement.
- If verification fails or is disputed within 7 days, funds remain held and an escalation review is initiated.
