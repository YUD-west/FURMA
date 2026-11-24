use anchor_lang::prelude::*;

declare_id!("FuRMA111111111111111111111111111111111111111");

#[program]
pub mod furma {
    use super::*;

    /// 1. Citizen reports a broken water point
    pub fn report_incident(
        ctx: Context<ReportIncident>,
        water_point_id: String,
        latitude: i64,
        longitude: i64,
        evidence_hash: [u8; 32],
    ) -> Result<()> {
        let incident = &mut ctx.accounts.incident;
        incident.reporter = ctx.accounts.reporter.key();
        incident.water_point_id = water_point_id;
        incident.latitude = latitude;
        incident.longitude = longitude;
        incident.evidence_hash = evidence_hash;
        incident.status = IncidentStatus::Reported;
        incident.institution = Pubkey::default();
        incident.technician = Pubkey::default();
        incident.verifier = Pubkey::default();
        incident.repair_evidence_hash = [0u8; 32];
        incident.created_at = Clock::get()?.unix_timestamp;
        incident.updated_at = incident.created_at;

        emit!(IncidentReportedEvent {
            incident: incident.key(),
            reporter: incident.reporter,
            water_point_id: incident.water_point_id.clone(),
        });

        Ok(())
    }

    /// 3. Responsible institution accepts ownership
    pub fn accept_responsibility(ctx: Context<AcceptResponsibility>) -> Result<()> {
        let incident = &mut ctx.accounts.incident;
        require!(
            incident.status == IncidentStatus::Reported || incident.status == IncidentStatus::Corroborated,
            FurmaError::InvalidStateTransition
        );

        incident.institution = ctx.accounts.institution.key();
        incident.status = IncidentStatus::Accepted;
        incident.updated_at = Clock::get()?.unix_timestamp;

        emit!(ResponsibilityAcceptedEvent {
            incident: incident.key(),
            institution: incident.institution,
        });

        Ok(())
    }

    /// 4. Institution assigns certified technician
    pub fn assign_technician(
        ctx: Context<AssignTechnician>,
        technician: Pubkey,
    ) -> Result<()> {
        let incident = &mut ctx.accounts.incident;
        require!(
            incident.institution == ctx.accounts.institution.key(),
            FurmaError::UnauthorizedInstitution
        );
        require!(
            incident.status == IncidentStatus::Accepted,
            FurmaError::InvalidStateTransition
        );

        incident.technician = technician;
        incident.status = IncidentStatus::Assigned;
        incident.updated_at = Clock::get()?.unix_timestamp;

        emit!(TechnicianAssignedEvent {
            incident: incident.key(),
            technician,
        });

        Ok(())
    }

    /// 5. Technician submits repair claim (Claimed - not yet proven)
    pub fn submit_repair_claim(
        ctx: Context<SubmitRepairClaim>,
        repair_evidence_hash: [u8; 32],
    ) -> Result<()> {
        let incident = &mut ctx.accounts.incident;
        require!(
            incident.technician == ctx.accounts.technician.key(),
            FurmaError::UnauthorizedTechnician
        );
        require!(
            incident.status == IncidentStatus::Assigned,
            FurmaError::InvalidStateTransition
        );

        incident.repair_evidence_hash = repair_evidence_hash;
        incident.status = IncidentStatus::RepairClaimed;
        incident.updated_at = Clock::get()?.unix_timestamp;

        emit!(RepairClaimedEvent {
            incident: incident.key(),
            technician: incident.technician,
        });

        Ok(())
    }

    /// 6. Independent Verifier verifies physical restoration (Proof)
    pub fn verify_restoration(
        ctx: Context<VerifyRestoration>,
        is_restored: bool,
        proof_hash: [u8; 32],
    ) -> Result<()> {
        let incident = &mut ctx.accounts.incident;
        let verifier_key = ctx.accounts.verifier.key();

        // STRICT ANTI-COLLUSION RULE:
        // Verifier cannot be the technician or the responsible institution
        require!(
            verifier_key != incident.technician,
            FurmaError::VerifierCannotBeTechnician
        );
        require!(
            verifier_key != incident.institution,
            FurmaError::VerifierCannotBeInstitution
        );
        require!(
            incident.status == IncidentStatus::RepairClaimed,
            FurmaError::InvalidStateTransition
        );

        incident.verifier = verifier_key;
        incident.updated_at = Clock::get()?.unix_timestamp;

        if is_restored {
            incident.status = IncidentStatus::Verified;
            emit!(RestorationVerifiedEvent {
                incident: incident.key(),
                verifier: verifier_key,
                proof_hash,
            });
        } else {
            incident.status = IncidentStatus::Disputed;
            emit!(RestorationDisputedEvent {
                incident: incident.key(),
                verifier: verifier_key,
                proof_hash,
            });
        }

        Ok(())
    }
}

// -------------------------------------------------------------
// Accounts & Contexts
// -------------------------------------------------------------

#[derive(Accounts)]
#[instruction(water_point_id: String)]
pub struct ReportIncident<'info> {
    #[account(
        init,
        payer = reporter,
        space = 8 + Incident::LEN,
        seeds = [b"incident", reporter.key().as_ref(), water_point_id.as_bytes()],
        bump
    )]
    pub incident: Account<'info, Incident>,
    #[account(mut)]
    pub reporter: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct AcceptResponsibility<'info> {
    #[account(mut)]
    pub incident: Account<'info, Incident>,
    pub institution: Signer<'info>,
}

#[derive(Accounts)]
pub struct AssignTechnician<'info> {
    #[account(mut)]
    pub incident: Account<'info, Incident>,
    pub institution: Signer<'info>,
}

#[derive(Accounts)]
pub struct SubmitRepairClaim<'info> {
    #[account(mut)]
    pub incident: Account<'info, Incident>,
    pub technician: Signer<'info>,
}

#[derive(Accounts)]
pub struct VerifyRestoration<'info> {
    #[account(mut)]
    pub incident: Account<'info, Incident>,
    pub verifier: Signer<'info>,
}

// -------------------------------------------------------------
// Data Structures
// -------------------------------------------------------------

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum IncidentStatus {
    Reported,
    Corroborated,
    Accepted,
    Assigned,
    RepairClaimed,
    Verified,
    Disputed,
    Closed,
}

#[account]
pub struct Incident {
    pub reporter: Pubkey,
    pub institution: Pubkey,
    pub technician: Pubkey,
    pub verifier: Pubkey,
    pub water_point_id: String,
    pub latitude: i64,
    pub longitude: i64,
    pub evidence_hash: [u8; 32],
    pub repair_evidence_hash: [u8; 32],
    pub status: IncidentStatus,
    pub created_at: i64,
    pub updated_at: i64,
}

impl Incident {
    pub const LEN: usize = 32 + 32 + 32 + 32 + 64 + 8 + 8 + 32 + 32 + 1 + 8 + 8;
}

// -------------------------------------------------------------
// Events & Errors
// -------------------------------------------------------------

#[event]
pub struct IncidentReportedEvent {
    pub incident: Pubkey,
    pub reporter: Pubkey,
    pub water_point_id: String,
}

#[event]
pub struct ResponsibilityAcceptedEvent {
    pub incident: Pubkey,
    pub institution: Pubkey,
}

#[event]
pub struct TechnicianAssignedEvent {
    pub incident: Pubkey,
    pub technician: Pubkey,
}

#[event]
pub struct RepairClaimedEvent {
    pub incident: Pubkey,
    pub technician: Pubkey,
}

#[event]
pub struct RestorationVerifiedEvent {
    pub incident: Pubkey,
    pub verifier: Pubkey,
    pub proof_hash: [u8; 32],
}

#[event]
pub struct RestorationDisputedEvent {
    pub incident: Pubkey,
    pub verifier: Pubkey,
    pub proof_hash: [u8; 32],
}

#[error_code]
pub enum FurmaError {
    #[msg("Invalid state transition for the requested action.")]
    InvalidStateTransition,
    #[msg("Signer is not the authorized institution.")]
    UnauthorizedInstitution,
    #[msg("Signer is not the assigned technician.")]
    UnauthorizedTechnician,
    #[msg("Anti-Collusion: Independent verifier cannot be the technician.")]
    VerifierCannotBeTechnician,
    #[msg("Anti-Collusion: Independent verifier cannot be the institution.")]
    VerifierCannotBeInstitution,
}
