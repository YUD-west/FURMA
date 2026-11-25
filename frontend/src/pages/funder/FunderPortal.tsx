import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { solanaService } from '../../services/solana';
import type { EscrowFunding } from '../../types';

export function FunderPortal() {
  const [escrows, setEscrows] = useState<EscrowFunding[]>([]);
  const [solanaReceipt, setSolanaReceipt] = useState<{ signature: string; explorerUrl: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);

  const loadFunding = () => {
    api.listFundingPools().then((data) => {
      if (data.pools && data.pools[0] && data.pools[0].escrows) {
        setEscrows(data.pools[0].escrows);
      }
    });
  };

  useEffect(() => {
    loadFunding();
  }, []);

  const handleRelease = async (escrowId: string) => {
    setReleasing(true);
    try {
      const res = await api.releaseEscrow(escrowId);
      if (res.error) {
        setMessage(`Release Blocked: ${res.error}`);
      } else {
        // Record release on Solana Devnet
        const receipt = await solanaService.recordEscrowDisbursement({
          escrowId,
          incidentId: 'inc-ambo-001',
          funderId: 'funder-oromia-01',
          amountEtb: 150000,
          recipientOrg: 'Oromia Water Board',
          timestamp: new Date().toISOString(),
        });
        setSolanaReceipt({ signature: receipt.signature, explorerUrl: receipt.explorerUrl });
        setMessage(res.message || 'Milestone escrow successfully released on Solana Devnet!');
        loadFunding();
      }
    } catch {
      setMessage('Network error during escrow disbursement.');
    } finally {
      setReleasing(false);
    }
  };

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Funder & Escrow Capital Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 7: Conditional milestone escrow disbursement tied to on-chain verified restoration.
      </p>

      {message && (
        <div
          style={{
            marginTop: '20px',
            padding: '12px 16px',
            background: message.includes('Blocked') ? 'rgba(192,146,79,.15)' : 'rgba(141,181,171,.15)',
            borderLeft: `4px solid ${message.includes('Blocked') ? 'var(--ochre)' : 'var(--water)'}`,
            color: message.includes('Blocked') ? 'var(--ochre)' : 'var(--water)',
            borderRadius: '2px',
          }}
        >
          {message}
        </div>
      )}

      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {escrows.map((escrow) => {
          const isReleased = escrow.status === 'RELEASED';

          return (
            <div key={escrow.id} style={{ background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <span style={{ fontSize: '.85rem', color: isReleased ? 'var(--water)' : 'var(--ochre)' }}>
                    Conditional Milestone Escrow Contract
                  </span>
                  <h3 style={{ marginTop: '6px' }}>Ambo Kebele 02 Rehabilitation Grant</h3>
                  <p className="muted" style={{ margin: '4px 0' }}>
                    Locked Amount: <strong style={{ color: 'var(--ivory)' }}>{escrow.amountSol} SOL</strong> ($4,250 USD) • Funder: {escrow.funderName}
                  </p>
                </div>
                <span
                  style={{
                    padding: '8px 16px',
                    borderRadius: '2px',
                    fontWeight: 600,
                    fontSize: '.85rem',
                    background: isReleased ? 'rgba(141,181,171,.2)' : 'rgba(192,146,79,.2)',
                    color: isReleased ? 'var(--water)' : 'var(--ochre)',
                  }}
                >
                  {isReleased ? 'FUNDS RELEASED' : 'HELD IN ESCROW'}
                </span>
              </div>

              <div style={{ marginTop: '24px', borderTop: '1px solid var(--clay)', paddingTop: '20px' }}>
                <h4>Milestone Release Conditions:</h4>
                <ul style={{ margin: '14px 0 24px', paddingLeft: '20px', color: 'var(--stone)', lineHeight: 1.8 }}>
                  <li style={{ color: escrow.conditions?.repairClaimSubmitted ? 'var(--water)' : 'var(--stone)' }}>
                    {escrow.conditions?.repairClaimSubmitted ? '✓' : '○'} Step 5: Technician repair evidence & parts receipt submitted
                  </li>
                  <li style={{ color: escrow.conditions?.independentlyVerified ? 'var(--water)' : 'var(--stone)' }}>
                    {escrow.conditions?.independentlyVerified ? '✓' : '○'} Step 6: Independent third-party proof of flowing water verified
                  </li>
                  <li style={{ color: escrow.conditions?.noOpenDisputes ? 'var(--water)' : 'var(--stone)' }}>
                    {escrow.conditions?.noOpenDisputes ? '✓' : '○'} Step 7: Zero open community or verifier disputes
                  </li>
                </ul>

                {!isReleased ? (
                  <button
                    className="btn p"
                    disabled={releasing}
                    onClick={() => handleRelease(escrow.id)}
                  >
                    {releasing ? 'Executing Solana Release...' : 'Execute Conditional Escrow Release'}
                  </button>
                ) : (
                  <div>
                    <div style={{ padding: '12px 16px', background: 'var(--basalt)', borderRadius: '2px', fontSize: '.85rem', color: 'var(--water)' }}>
                      ✓ Escrow released and incident closed. Devnet Signature: {solanaReceipt?.signature || escrow.releaseTxSignature || '5J4...8kP'}
                    </div>
                    {solanaReceipt && (
                      <div style={{ marginTop: '10px' }}>
                        <a
                          href={solanaReceipt.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: '.82rem', color: 'var(--water)', textDecoration: 'underline' }}
                        >
                          View Escrow Release Transaction on Solana Explorer (Devnet) ↗
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
