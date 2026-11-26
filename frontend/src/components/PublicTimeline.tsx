import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useTranslation } from '../i18n';
import type { Incident } from '../types';

export function PublicTimeline() {
  const { t } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const getStatusBadgeText = (status: string) => {
    switch (status) {
      case 'REPORTED': return t.statuses.reported;
      case 'CORROBORATING': return t.statuses.corroborating;
      case 'ACCEPTED': return t.statuses.accepted;
      case 'ASSIGNED': return t.statuses.assigned;
      case 'REPAIR_CLAIMED': return t.statuses.repairClaimed;
      case 'UNDER_VERIFICATION': return t.statuses.underVerification;
      case 'VERIFIED': return t.statuses.verified;
      case 'DISPUTED': return t.statuses.disputed;
      case 'CLOSED': return t.statuses.closed;
      default: return status;
    }
  };

  useEffect(() => {
    api.getIncidents().then((data) => {
      setIncidents(data);
      setLoading(false);
    });
  }, []);

  return (
    <div className="portal-card" style={{ background: 'var(--earth)', border: '1px solid var(--clay)', borderRadius: '4px', padding: 'clamp(14px, 4vw, 24px)', marginTop: '28px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.35rem' }}>{t.timeline.title}</h3>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '.88rem' }}>
            {t.timeline.subtitle}
          </p>
        </div>
        <span style={{ fontSize: '.8rem', color: 'var(--water)', padding: '4px 10px', background: 'rgba(141,181,171,.15)', borderRadius: '2px' }}>
          {t.timeline.liveLedger}
        </span>
      </div>

      {loading ? (
        <p className="muted" style={{ fontSize: '.9rem' }}>{t.timeline.loading}</p>
      ) : incidents.length === 0 ? (
        <p className="muted" style={{ fontSize: '.9rem' }}>{t.timeline.noIncidents}</p>
      ) : (
        incidents.map((incident) => (
          <div
            key={incident.id}
            style={{
              padding: 'clamp(14px, 3.5vw, 20px)',
              background: 'var(--basalt)',
              border: '1px solid var(--clay)',
              borderRadius: '2px',
              marginBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <strong style={{ fontSize: '1.1rem', color: 'var(--ivory)' }}>{incident.waterPointName}</strong>
                <div style={{ fontSize: '.82rem', color: 'var(--stone)', marginTop: '2px' }}>
                  {t.common.ticket}: <span className="ltr-val">{incident.ticketNumber}</span> • [{incident.waterPointCode}] • {incident.reporterName}
                </div>
              </div>
              <span
                style={{
                  fontSize: '.8rem',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: '2px',
                  background:
                    incident.status === 'VERIFIED' || incident.status === 'CLOSED'
                      ? 'rgba(141,181,171,.2)'
                      : incident.status === 'REPAIR_CLAIMED'
                      ? 'rgba(192,146,79,.2)'
                      : incident.status === 'DISPUTED'
                      ? 'rgba(192,146,79,.25)'
                      : 'rgba(166,157,137,.2)',
                  color:
                    incident.status === 'VERIFIED' || incident.status === 'CLOSED'
                      ? 'var(--water)'
                      : incident.status === 'REPAIR_CLAIMED' || incident.status === 'DISPUTED'
                      ? 'var(--ochre)'
                      : 'var(--ivory)',
                }}
              >
                {getStatusBadgeText(incident.status)}
              </span>
            </div>

            <p style={{ margin: '14px 0', fontSize: '.92rem', color: 'var(--text-highlight)' }}>
              {incident.description}
            </p>

            {/* Audit log steps */}
            <div style={{ borderTop: '1px solid var(--clay)', paddingTop: '14px', marginTop: '14px' }}>
              <div style={{ fontSize: '.8rem', color: 'var(--stone)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '10px' }}>
                {t.timeline.restorationLifecycleEvents}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {incident.auditLog?.map((log, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '12px', fontSize: '.85rem', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--ochre)', minWidth: '130px' }}>[{log.action}]</span>
                    <span style={{ color: 'var(--ivory)' }}>{log.actor}</span>
                    {log.details && <span style={{ color: 'var(--stone)' }}>— {log.details}</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Cryptographic hash proof */}
            {incident.repairEvidence?.evidenceHashSha256 && (
              <div style={{ marginTop: '12px', padding: '8px 12px', background: 'var(--earth)', borderRadius: '2px', fontSize: '.78rem', color: 'var(--stone)' }}>
                {t.timeline.evidenceSha256Digest}: <span className="ltr-val" style={{ fontFamily: 'monospace', wordBreak: 'break-all', overflowWrap: 'anywhere' }}>{incident.repairEvidence.evidenceHashSha256}</span>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}