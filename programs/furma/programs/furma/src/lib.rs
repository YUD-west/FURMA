use anchor_lang::prelude::*;
use anchor_lang::system_program::{transfer, Transfer};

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

    /// 2. Responsible institution accepts ownership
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

    /// 3. Institution assigns certified technician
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
            incident.status == IncidentStatus::Accepted || incident.status == IncidentStatus::Disputed,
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

    /// 4. Funder locks funds in the Escrow Vault PDA tied to the incident
    pub fn initialize_escrow(
        ctx: Context<InitializeEscrow>,
        amount_lamports: u64,
    ) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        let incident = &ctx.accounts.incident;

        escrow.funder = ctx.accounts.funder.key();
        escrow.incident = incident.key();
        escrow.technician = incident.technician;
        escrow.amount_lamports = amount_lamports;
        escrow.status = EscrowStatus::Held;
        escrow.bump = ctx.bumps.escrow;
        escrow.created_at = Clock::get()?.unix_timestamp;
        escrow.released_at = 0;

        // Transfer funds from funder to escrow PDA vault
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            Transfer {
                from: ctx.accounts.funder.to_account_info(),
                to: escrow.to_account_info(),
            },
        );
        transfer(cpi_context, amount_lamports)?;

        emit!(EscrowDepositedEvent {
            escrow: escrow.key(),
            incident: incident.key(),
            funder: escrow.funder,
            amount_lamports,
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

    /// 7. Conditional Milestone Release:
    /// Release locked funds from Escrow Vault PDA to the certified technician
    /// ONLY if independent physical verification succeeded!
    pub fn release_milestone(ctx: Context<ReleaseMilestone>) -> Result<()> {
        let incident = &ctx.accounts.incident;
        let escrow = &mut ctx.accounts.escrow;

        require!(
            escrow.status == EscrowStatus::Held,
            FurmaError::EscrowNotHeld
        );
        require!(
            incident.status == IncidentStatus::Verified,
            FurmaError::IncidentNotVerified
        );
        require!(
            incident.technician == ctx.accounts.technician.key(),
            FurmaError::UnauthorizedTechnician
        );

        let amount = escrow.amount_lamports;
        **escrow.to_account_info().try_borrow_mut_lamports()? -= amount;
        **ctx.accounts.technician.to_account_info().try_borrow_mut_lamports()? += amount;

        escrow.status = EscrowStatus::Released;
        escrow.released_at = Clock::get()?.unix_timestamp;

        emit!(EscrowReleasedEvent {
            escrow: escrow.key(),
            incident: incident.key(),
            recipient: ctx.accounts.technician.key(),
            amount_lamports: amount,
        });

        Ok(())
    }

    /// 8. Refund Escrow on Verified Dispute:
    /// If physical verification fails or dispute is confirmed, refund deposited funds back to the funder
    pub fn refund_dispute(ctx: Context<RefundDispute>) -> Result<()> {
        let incident = &ctx.accounts.incident;
        let escrow = &mut ctx.accounts.escrow;

        require!(
            escrow.status == EscrowStatus::Held,
            FurmaError::EscrowNotHeld
        );
        require!(
            incident.status == IncidentStatus::Disputed,
            FurmaError::IncidentNotDisputed
        );
        require!(
            escrow.funder == ctx.accounts.funder.key(),
            FurmaError::UnauthorizedFunder
        );

        let amount = escrow.amount_lamports;
        **escrow.to_account_info().try_borrow_mut_lamports()? -= amount;
        **ctx.accounts.funder.to_account_info().try_borrow_mut_lamports()? += amount;

        escrow.status = EscrowStatus::Refunded;
        escrow.released_at = Clock::get()?.unix_timestamp;

        emit!(EscrowRefundedEvent {
            escrow: escrow.key(),
            incident: incident.key(),
            funder: ctx.accounts.funder.key(),
            amount_lamports: amount,
        });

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
pub struct InitializeEscrow<'info> {
    #[account(
        init,
        payer = funder,
        space = 8 + EscrowAccount::LEN,
        seeds = [b"escrow", incident.key().as_ref()],
        bump
    )]
    pub escrow: Account<'info, EscrowAccount>,
    pub incident: Account<'info, Incident>,
    #[account(mut)]
    pub funder: Signer<'info>,
    pub system_program: Program<'info, System>,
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

#[derive(Accounts)]
pub struct ReleaseMilestone<'info> {
    #[account(
        mut,
        seeds = [b"escrow", incident.key().as_ref()],
        bump = escrow.bump,
    )]
    pub escrow: Account<'info, EscrowAccount>,
    pub incident: Account<'info, Incident>,
    #[account(mut)]
    /// CHECK: Recipient technician account verified against incident.technician
    pub technician: AccountInfo<'info>,
    pub caller: Signer<'info>,
}

#[derive(Accounts)]
pub struct RefundDispute<'info> {
    #[account(
        mut,
        seeds = [b"escrow", incident.key().as_ref()],
        bump = escrow.bump,
    )]
    pub escrow: Account<'info, EscrowAccount>,
    pub incident: Account<'info, Incident>,
    #[account(mut)]
    pub funder: Signer<'info>,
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

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum EscrowStatus {
    Held,
    Released,
    Refunded,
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

#[account]
pub struct EscrowAccount {
    pub funder: Pubkey,
    pub incident: Pubkey,
    pub technician: Pubkey,
    pub amount_lamports: u64,
    pub status: EscrowStatus,
    pub bump: u8,
    pub created_at: i64,
    pub released_at: i64,
}

impl EscrowAccount {
    pub const LEN: usize = 32 + 32 + 32 + 8 + 1 + 1 + 8 + 8;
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
pub struct EscrowDepositedEvent {
    pub escrow: Pubkey,
    pub incident: Pubkey,
    pub funder: Pubkey,
    pub amount_lamports: u64,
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

#[event]
pub struct EscrowReleasedEvent {
    pub escrow: Pubkey,
    pub incident: Pubkey,
    pub recipient: Pubkey,
    pub amount_lamports: u64,
}

#[event]
pub struct EscrowRefundedEvent {
    pub escrow: Pubkey,
    pub incident: Pubkey,
    pub funder: Pubkey,
    pub amount_lamports: u64,
}

#[error_code]
pub enum FurmaError {
    #[msg("Invalid state transition for the requested action.")]
    InvalidStateTransition,
    #[msg("Signer is not the authorized institution.")]
    UnauthorizedInstitution,
    #[msg("Signer is not the assigned technician.")]
    UnauthorizedTechnician,
    #[msg("Signer is not the original funder.")]
    UnauthorizedFunder,
    #[msg("Anti-Collusion: Independent verifier cannot be the technician.")]
    VerifierCannotBeTechnician,
    #[msg("Anti-Collusion: Independent verifier cannot be the institution.")]
    VerifierCannotBeInstitution,
    #[msg("Escrow is not in HELD status.")]
    EscrowNotHeld,
    #[msg("Incident restoration is not yet VERIFIED.")]
    IncidentNotVerified,
    #[msg("Incident is not in DISPUTED status.")]
    IncidentNotDisputed,
}
