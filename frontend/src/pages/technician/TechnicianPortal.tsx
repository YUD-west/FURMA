import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useTranslation } from '../../i18n';
import type { Incident } from '../../types';

export function TechnicianPortal() {
  const { t, isRtl } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [workDescription, setWorkDescription] = useState('');
  const [parts, setParts] = useState('');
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
    const finalParts = parts.trim() || t.technician.defaultPartsReplaced;
    const finalWorkDescription = workDescription.trim() || t.technician.defaultWorkDescription;
    const partsArray = finalParts.split(',').map((p) => p.trim()).filter(Boolean);

    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: 'REPAIR_CLAIMED' } : inc))
    );
    setMessage(t.technician.claimSuccessMessage);
    setWorkDescription('');
    setParts('');

    try {
      const res = await api.submitRepairClaim({
        incidentId,
        workDescription: finalWorkDescription,
        partsReplaced: partsArray,
        evidenceMediaUrls: ['/assets/evidence/repaired-cylinder.jpg', '/assets/evidence/parts-receipt.jpg'],
      });
      setMessage(res.message || t.technician.claimSuccessMessage);
      loadIncidents();
    } catch {
      setMessage(t.common.error);
      loadIncidents();
    } finally {
      setSubmitting(false);
    }
  };

  const assignedIncidents = incidents.filter((i) => i.status === 'ASSIGNED' || i.status === 'REPAIR_CLAIMED');

  return (
    <div className="wrap">
      <h2>{t.technician.title}</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        {t.technician.subtitle}
      </p>

      {message && (
        <div
          style={{
            marginTop: '20px',
            padding: '12px 16px',
            background: 'rgba(141,181,171,.15)',
            borderLeft: isRtl ? 'none' : '4px solid var(--water)',
            borderRight: isRtl ? '4px solid var(--water)' : 'none',
            color: 'var(--water)',
            borderRadius: '2px',
          }}
        >
          {message}
        </div>
      )}

      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {assignedIncidents.length === 0 ? (
          <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
            <p className="muted">{t.technician.noWorkOrders}</p>
          </div>
        ) : (
          assignedIncidents.map((inc) => {
            const isClaimed = inc.status === 'REPAIR_CLAIMED';

            return (
              <div key={inc.id} className="portal-card" style={{ background: 'var(--earth)', padding: 'clamp(14px, 4vw, 28px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '.85rem', color: isClaimed ? 'var(--ochre)' : 'var(--water)' }}>
                      {isClaimed ? t.technician.claimSubmittedAwaiting : t.technician.activeWorkOrder}
                    </span>
                    <h3 style={{ marginTop: '6px' }}>{inc.waterPointName}</h3>
                    <p className="muted" style={{ margin: '6px 0' }}>{t.common.ticket}: <span className="ltr-val">{inc.ticketNumber}</span> • {inc.description}</p>
                  </div>
                  <span style={{ padding: '6px 14px', background: 'var(--clay)', borderRadius: '2px', fontSize: '.85rem' }}>
                    {t.common.status}: {isClaimed ? t.statuses.repairClaimed : t.statuses.assigned}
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
                        {t.technician.partsReplacedLabel}
                      </label>
                      <input
                        type="text"
                        placeholder={t.technician.defaultPartsReplaced}
                        value={parts}
                        onChange={(e) => setParts(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                      />
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        {t.technician.workDescriptionLabel}
                      </label>
                      <textarea
                        rows={3}
                        placeholder={t.technician.defaultWorkDescription}
                        value={workDescription}
                        onChange={(e) => setWorkDescription(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                      />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        {t.technician.claimHashLabel}
                      </label>
                      <div className="ltr-val" style={{ padding: '12px', background: 'var(--basalt)', border: '1px dashed var(--stone)', borderRadius: '2px', color: 'var(--stone)', fontSize: '.85rem', width: '100%' }}>
                        ✓ before_repair.jpg, cylinder_disassembled.jpg, parts_invoice.pdf
                      </div>
                    </div>

                    <button type="submit" className="btn p" style={{ width: '100%', minHeight: '48px' }} disabled={submitting}>
                      {submitting ? t.common.submitting : t.technician.submitClaimButton}
                    </button>
                  </form>
                ) : (
                  <div style={{ marginTop: '20px', padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px' }}>
                    <div style={{ color: 'var(--ochre)', fontWeight: 600 }}>{t.technician.claimHashLabel}:</div>
                    <p style={{ fontSize: '.9rem', margin: '6px 0', color: 'var(--text-highlight)' }}>
                      {inc.repairEvidence?.workDescription}
                    </p>
                    <div className="ltr-val" style={{ fontSize: '.8rem', color: 'var(--stone)', fontFamily: 'monospace', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>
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