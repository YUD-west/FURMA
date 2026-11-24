import { useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Incident } from '../types';

export function PublicTimeline() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getIncidents().then((data) => {
      setIncidents(data);
      setLoading(false);
    });
  }, []);

  return (
    <div style={{ background: 'var(--earth)', border: '1px solid var(--clay)', borderRadius: '4px', padding: '28px', marginTop: '32px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.35rem' }}>Public Accountability Timeline</h3>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: '.88rem' }}>
            Immutable, tamper-evident audit log of every infrastructure transition from report to proven restoration
          </p>
        </div>
        <span style={{ fontSize: '.8rem', color: 'var(--water)', padding: '4px 10px', background: 'rgba(141,181,171,.15)', borderRadius: '2px' }}>
          Live Ledger
        </span>
      </div>

      {loading ? (
        <p className="muted" style={{ fontSize: '.9rem' }}>Loading timeline events...</p>
      ) : incidents.length === 0 ? (
        <p className="muted" style={{ fontSize: '.9rem' }}>No public incidents on record.</p>
      ) : (
        incidents.map((incident) => (
          <div
            key={incident.id}
            style={{
              padding: '20px',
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
                  Ticket: {incident.ticketNumber} • Code: {incident.waterPointCode} • Reported by: {incident.reporterName}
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
                      : 'rgba(166,157,137,.2)',
                  color:
                    incident.status === 'VERIFIED' || incident.status === 'CLOSED'
                      ? 'var(--water)'
                      : incident.status === 'REPAIR_CLAIMED'
                      ? 'var(--ochre)'
                      : 'var(--ivory)',
                }}
              >
                {incident.status}
              </span>
            </div>

            <p style={{ margin: '14px 0', fontSize: '.92rem', color: '#d8d0bd' }}>
              {incident.description}
            </p>

            {/* Audit log steps */}
            <div style={{ borderTop: '1px solid var(--clay)', paddingTop: '14px', marginTop: '14px' }}>
              <div style={{ fontSize: '.8rem', color: 'var(--stone)', textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: '10px' }}>
                Restoration Lifecycle Events
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {incident.auditLog?.map((log, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '12px', fontSize: '.85rem' }}>
                    <span style={{ color: 'var(--ochre)', minWidth: '130px' }}>[{log.action}]</span>
                    <span style={{ color: 'var(--ivory)' }}>{log.actor}</span>
                    {log.details && <span style={{ color: 'var(--stone)' }}>— {log.details}</span>}
                  </div>
                ))}
              </div>
            </div>

            {/* Cryptographic hash proof */}
            {incident.repairEvidence?.evidenceHashSha256 && (
              <div style={{ marginTop: '12px', padding: '8px 12px', background: 'var(--earth)', borderRadius: '2px', fontSize: '.78rem', color: 'var(--stone)', fontFamily: 'monospace' }}>
                Evidence SHA-256 Digest: {incident.repairEvidence.evidenceHashSha256}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
