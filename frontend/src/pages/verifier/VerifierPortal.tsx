import { useState } from 'react';

export function VerifierPortal() {
  const [verified, setVerified] = useState<boolean | null>(null);

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Independent Verifier Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 6 & 7: The step that counts. Confirm physical restoration on the ground.
      </p>

      <div style={{ marginTop: '24px', padding: '16px 20px', background: 'rgba(141,181,171,.12)', borderLeft: '4px solid var(--water)', borderRadius: '2px' }}>
        <strong style={{ color: 'var(--water)' }}>Anti-Collusion Invariant Enforced:</strong>
        <p style={{ fontSize: '.9rem', margin: '4px 0 0', color: 'var(--stone)' }}>
          You are authenticated as an independent third party. You are neither the assigned technician nor the managing institution for this asset.
        </p>
      </div>

      <div style={{ marginTop: '32px', background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '.85rem', color: 'var(--ochre)' }}>Pending Independent Field Verification</span>
            <h3 style={{ marginTop: '6px' }}>Ambo Kebele 02 Community Well</h3>
            <p className="muted" style={{ margin: '6px 0' }}>Technician Claim: "Repair completed & parts replaced."</p>
          </div>
          <span style={{ padding: '6px 14px', background: 'rgba(192,146,79,.2)', color: 'var(--ochre)', borderRadius: '2px', fontSize: '.85rem' }}>
            Awaiting Physical Proof
          </span>
        </div>

        <div style={{ marginTop: '28px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
              Measured Flow Rate (Liters / Minute)
            </label>
            <input
              type="number"
              defaultValue="14.5"
              style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
              GPS Distance Validation
            </label>
            <div style={{ padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px', color: 'var(--water)', fontSize: '.95rem' }}>
              ✓ 12 meters from water point coordinates
            </div>
          </div>
        </div>

        <div style={{ marginTop: '20px' }}>
          <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
            Flowing Water Video Proof
          </label>
          <div style={{ padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px', color: 'var(--stone)', fontSize: '.9rem' }}>
            water_flow_proof_1080p.mp4 (Continuous stream verified for 60 seconds)
          </div>
        </div>

        <div style={{ marginTop: '32px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <button
            className="btn p"
            style={{ background: 'var(--water)', borderColor: 'var(--water)', color: 'var(--basalt)' }}
            disabled={verified !== null}
            onClick={() => setVerified(true)}
          >
            {verified === true ? '✓ Verified: Water is Flowing (Signed on Solana)' : 'Confirm Restoration (Prove Water is Flowing)'}
          </button>
          <button
            className="btn"
            style={{ borderColor: 'var(--ochre)', color: 'var(--ochre)' }}
            disabled={verified !== null}
            onClick={() => setVerified(false)}
          >
            {verified === false ? 'Disputed (Incident Remains Open)' : 'Dispute Claim (Water Not Restored)'}
          </button>
        </div>
      </div>
    </div>
  );
}
