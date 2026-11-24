import { useState } from 'react';

export function FunderPortal() {
  const [released, setReleased] = useState(false);

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Funder & Escrow Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Conditional funding tied directly to Solana on-chain verification attestations.
      </p>

      <div style={{ marginTop: '40px', background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <span style={{ fontSize: '.85rem', color: 'var(--water)' }}>Restoration Escrow Contract</span>
            <h3 style={{ marginTop: '6px' }}>Ambo Rural Water Rehabilitation Grant #04</h3>
            <p className="muted" style={{ margin: '6px 0' }}>Locked Amount: 25.0 SOL ($4,250 USD) • Recipient: Certified Repair Pool</p>
          </div>
          <span
            style={{
              padding: '8px 16px',
              background: released ? 'rgba(141,181,171,.2)' : 'rgba(192,146,79,.2)',
              color: released ? 'var(--water)' : 'var(--ochre)',
              borderRadius: '2px',
              fontWeight: 600,
            }}
          >
            {released ? 'FUNDS RELEASED' : 'HELD IN ESCROW'}
          </span>
        </div>

        <div style={{ marginTop: '28px' }}>
          <h4>Required Smart Contract Conditions:</h4>
          <ul style={{ margin: '14px 0 24px', paddingLeft: '20px', color: 'var(--stone)', lineHeight: 1.8 }}>
            <li>✓ Repair evidence & parts receipt submitted by technician</li>
            <li>✓ Independent verifier attestation signed on-chain</li>
            <li>✓ 0 open community disputes within challenge window</li>
          </ul>

          <button
            className="btn p"
            disabled={released}
            onClick={() => setReleased(true)}
          >
            {released ? '✓ Escrow Disbursed on Solana' : 'Execute Milestone Release'}
          </button>
        </div>
      </div>
    </div>
  );
}
