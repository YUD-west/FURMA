import { useState } from 'react';

export function InstitutionPortal() {
  const [accepted, setAccepted] = useState(false);
  const [assigned, setAssigned] = useState(false);

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Institution & Utility Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 3 & 4: Formally accept responsibility for incidents you own and dispatch certified technicians.
      </p>

      <div style={{ marginTop: '40px', background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <span style={{ fontSize: '.85rem', color: 'var(--ochre)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
              Pending Ownership Acceptance
            </span>
            <h3 style={{ marginTop: '8px' }}>Ambo Kebele 02 Community Well (FURMA-2026-001)</h3>
            <p className="muted" style={{ margin: '8px 0' }}>Corroborated by 5 local residents • 1,200 beneficiaries affected</p>
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              className="btn p"
              disabled={accepted}
              onClick={() => setAccepted(true)}
            >
              {accepted ? '✓ Responsibility Accepted' : 'Step 3: Accept Responsibility By Name'}
            </button>
          </div>
        </div>

        {accepted && (
          <div style={{ marginTop: '28px', paddingTop: '28px', borderTop: '1px solid var(--clay)' }}>
            <h4>Step 4: Assign Certified Technician</h4>
            <p className="muted" style={{ fontSize: '.9rem', margin: '6px 0 16px' }}>
              Select an authorized technician for this repair contract.
            </p>
            <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
              <select
                style={{ padding: '10px 16px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                disabled={assigned}
              >
                <option>Desta Alemayehu (Cert #ET-TECH-482)</option>
                <option>Bekele Tadesse (Cert #ET-TECH-912)</option>
              </select>
              <button
                className="btn"
                style={{ borderColor: 'var(--water)', color: 'var(--water)' }}
                disabled={assigned}
                onClick={() => setAssigned(true)}
              >
                {assigned ? '✓ Technician Assigned' : 'Dispatch Technician'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
