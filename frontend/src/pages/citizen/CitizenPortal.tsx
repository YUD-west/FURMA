import { useState } from 'react';
import { WaterPointsMap } from '../../components/WaterPointsMap';

export function CitizenPortal() {
  const [reported, setReported] = useState(false);
  const [corroborated, setCorroborated] = useState(false);

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Citizen & Community Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 1 & 2: Report broken water points, upload GPS coordinates, and corroborate reports from neighbors.
      </p>

      {/* Regional Interactive Water Points Map */}
      <WaterPointsMap />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px', marginTop: '40px' }}>
        <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>Report an Incident (Step 1)</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            Flag a failed water point. Give the initial signal on the ground.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setReported(true);
            }}
          >
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Water Point Code</label>
              <input
                type="text"
                defaultValue="WP-ETH-AM-002"
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Breakage Description</label>
              <textarea
                rows={3}
                defaultValue="Pump cylinder leaking and handle has completely detached."
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>
            <button type="submit" className="btn p" style={{ width: '100%' }}>
              {reported ? '✓ Incident Reported (Awaiting Corroboration)' : 'Submit Report'}
            </button>
          </form>
        </div>

        <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>Corroborate Incidents (Step 2)</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            Confirm community reports so a single account never decides an incident alone.
          </p>
          <div style={{ padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: 'var(--water)' }}>WP-ETH-AM-002</strong>
              <small style={{ color: 'var(--ochre)' }}>4 corroborations</small>
            </div>
            <p style={{ fontSize: '.9rem', margin: '8px 0' }}>Reported: No water flow since yesterday morning.</p>
            <button
              className="btn"
              style={{ fontSize: '.85rem', padding: '8px 16px', marginTop: '8px' }}
              onClick={() => setCorroborated(true)}
            >
              {corroborated ? '✓ Corroborated (+1 Confirmed)' : 'Confirm This Water Point Is Broken'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
