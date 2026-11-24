import { useState } from 'react';

export function TechnicianPortal() {
  const [claimed, setClaimed] = useState(false);

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Technician Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 5: Execute repairs and submit evidence. (Remember: this is a claim, not yet proof).
      </p>

      <div style={{ marginTop: '40px', background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontSize: '.85rem', color: 'var(--water)' }}>Work Order Assigned to You</span>
            <h3 style={{ marginTop: '6px' }}>Ambo Kebele 02 Community Well</h3>
            <p className="muted" style={{ margin: '6px 0' }}>Ticket: FURMA-2026-001 • Afridev Handpump</p>
          </div>
          <span style={{ padding: '6px 14px', background: 'var(--clay)', borderRadius: '2px', fontSize: '.85rem' }}>
            Status: In Progress
          </span>
        </div>

        <form
          style={{ marginTop: '28px' }}
          onSubmit={(e) => {
            e.preventDefault();
            setClaimed(true);
          }}
        >
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
              Work Summary & Parts Replaced
            </label>
            <textarea
              rows={3}
              defaultValue="Replaced cup seal, bobbin, and adjusted connecting rods. Welded reinforced steel handle."
              style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
              Photo Evidence Upload
            </label>
            <div style={{ padding: '14px', border: '1px dashed var(--stone)', borderRadius: '2px', textAlign: 'center', color: 'var(--stone)', fontSize: '.9rem' }}>
              before_repair.jpg, after_repair.jpg attached
            </div>
          </div>

          <button type="submit" className="btn p" disabled={claimed}>
            {claimed ? '✓ Repair Claim Submitted (Awaiting Step 6 Independent Verification)' : 'Step 5: Submit Repair Evidence Claim'}
          </button>
        </form>
      </div>
    </div>
  );
}
