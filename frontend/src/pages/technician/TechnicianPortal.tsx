import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import type { Incident } from '../../types';

export function TechnicianPortal() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [workDescription, setWorkDescription] = useState('Replaced leather cup seals, adjusted connecting rods, and welded reinforced steel handle.');
  const [parts, setParts] = useState('Afridev U-Seal 63.5mm, Fulcrum Bobbin, Connecting Rod 12mm');
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleSubmitClaim = async (incidentId: string) => {
    setSubmitting(true);
    try {
      const partsArray = parts.split(',').map((p) => p.trim()).filter(Boolean);
      const res = await api.submitRepairClaim({
        incidentId,
        workDescription,
        partsReplaced: partsArray,
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg', '/assets/evidence/parts-receipt.jpg'],
      });
      setMessage(res.message || 'Repair claim submitted!');
      loadIncidents();
    } catch {
      setMessage('Failed to submit repair claim.');
    } finally {
      setSubmitting(false);
    }
  };

  const assignedIncidents = incidents.filter((i) => i.status === 'ASSIGNED' || i.status === 'REPAIR_CLAIMED');

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Certified Technician Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 5: Execute repairs and submit evidence. (Important: This is a claim; it is not yet proof until Step 6 verification).
      </p>

      {message && (
        <div style={{ marginTop: '20px', padding: '12px 16px', background: 'rgba(141,181,171,.15)', borderLeft: '4px solid var(--water)', color: 'var(--water)', borderRadius: '2px' }}>
          {message}
        </div>
      )}

      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {assignedIncidents.length === 0 ? (
          <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
            <p className="muted">No work orders currently assigned.</p>
          </div>
        ) : (
          assignedIncidents.map((inc) => {
            const isClaimed = inc.status === 'REPAIR_CLAIMED';

            return (
              <div key={inc.id} style={{ background: 'var(--earth)', padding: '32px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '.85rem', color: isClaimed ? 'var(--ochre)' : 'var(--water)' }}>
                      {isClaimed ? 'Step 5 Claim Submitted — Awaiting Step 6 Verification' : 'Active Work Order Assigned'}
                    </span>
                    <h3 style={{ marginTop: '6px' }}>{inc.waterPointName}</h3>
                    <p className="muted" style={{ margin: '6px 0' }}>Ticket: {inc.ticketNumber} • {inc.description}</p>
                  </div>
                  <span style={{ padding: '6px 14px', background: 'var(--clay)', borderRadius: '2px', fontSize: '.85rem' }}>
                    Status: {inc.status}
                  </span>
                </div>

                {!isClaimed ? (
                  <form
                    style={{ marginTop: '24px' }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSubmitClaim(inc.id);
                    }}
                  >
                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        Parts Replaced (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={parts}
                        onChange={(e) => setParts(e.target.value)}
                        required
                        style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                      />
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        Work Summary
                      </label>
                      <textarea
                        rows={3}
                        value={workDescription}
                        onChange={(e) => setWorkDescription(e.target.value)}
                        required
                        style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                      />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        Attached Field Photos
                      </label>
                      <div style={{ padding: '12px', background: 'var(--basalt)', border: '1px dashed var(--stone)', borderRadius: '2px', color: 'var(--stone)', fontSize: '.85rem' }}>
                        ✓ before_repair.jpg, cylinder_disassembled.jpg, parts_invoice.pdf
                      </div>
                    </div>

                    <button type="submit" className="btn p" disabled={submitting}>
                      {submitting ? 'Submitting Claim...' : 'Step 5: Submit Repair Evidence Claim'}
                    </button>
                  </form>
                ) : (
                  <div style={{ marginTop: '20px', padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px' }}>
                    <div style={{ color: 'var(--ochre)', fontWeight: 600 }}>Claim Recorded on Ledger:</div>
                    <p style={{ fontSize: '.9rem', margin: '6px 0', color: '#d8d0bd' }}>
                      {inc.repairEvidence?.workDescription}
                    </p>
                    <div style={{ fontSize: '.8rem', color: 'var(--stone)', fontFamily: 'monospace' }}>
                      SHA-256: {inc.repairEvidence?.evidenceHashSha256}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
