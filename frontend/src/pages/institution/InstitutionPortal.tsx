import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useTranslation } from '../../i18n';
import type { Incident } from '../../types';

export function InstitutionPortal() {
  const { t, isRtl } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedTech, setSelectedTech] = useState('usr-tech-01');
  const [techName, setTechName] = useState('');
  const [message, setMessage] = useState<string | null>(null);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleAccept = async (incidentId: string) => {
    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: 'ACCEPTED', institutionName: 'Ambo Water & Energy Bureau' } : inc))
    );
    setMessage(t.institution.acceptedMessage);

    try {
      const res = await api.acceptResponsibility(incidentId, 'Ambo Water & Energy Bureau');
      setMessage(res.message || t.institution.acceptedMessage);
      loadIncidents();
    } catch {
      setMessage(t.common.error);
      loadIncidents();
    }
  };

  const handleAssign = async (incidentId: string) => {
    const assignedName = techName || (selectedTech === 'usr-tech-02' ? t.institution.techOption2 : t.institution.techOption1);
    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === incidentId
          ? { ...inc, status: 'ASSIGNED', assignedTechId: selectedTech, assignedTechName: assignedName }
          : inc
      )
    );
    setMessage(t.institution.dispatchedMessage);

    try {
      const res = await api.assignTechnician(incidentId, selectedTech, assignedName);
      setMessage(res.message || t.institution.dispatchedMessage);
      loadIncidents();
    } catch {
      setMessage(t.common.error);
      loadIncidents();
    }
  };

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

  return (
    <div className="wrap">
      <h2>{t.institution.title}</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        {t.institution.subtitle}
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
        {incidents.map((inc) => {
          const isAccepted = inc.status === 'ACCEPTED' || inc.status === 'ASSIGNED' || inc.status === 'REPAIR_CLAIMED' || inc.status === 'VERIFIED';
          const isAssigned = inc.status === 'ASSIGNED' || inc.status === 'REPAIR_CLAIMED' || inc.status === 'VERIFIED';

          return (
            <div key={inc.id} className="portal-card" style={{ background: 'var(--earth)', padding: 'clamp(14px, 4vw, 24px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <span style={{ fontSize: '.8rem', color: 'var(--ochre)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
                    {t.institution.statusLabel}: {getStatusBadgeText(inc.status)}
                  </span>
                  <h3 style={{ marginTop: '6px' }}>{inc.waterPointName} ({inc.ticketNumber})</h3>
                  <p className="muted" style={{ margin: '6px 0' }}>
                    {inc.description} • {t.institution.corroboratedByResidents} ({inc.corroborations?.length || 0})
                  </p>
                  {inc.institutionName && (
                    <div style={{ fontSize: '.85rem', color: 'var(--stone)', marginTop: '4px' }}>
                      {t.institution.responsibleEntityLabel}: <strong style={{ color: 'var(--ivory)' }}>{inc.institutionName}</strong>
                    </div>
                  )}
                  {inc.assignedTechName && (
                    <div style={{ fontSize: '.85rem', color: 'var(--stone)', marginTop: '2px' }}>
                      {t.institution.assignedTechLabel}: <strong style={{ color: 'var(--water)' }}>{inc.assignedTechName}</strong>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  {!isAccepted && (
                    <button
                      className="btn p"
                      onClick={() => handleAccept(inc.id)}
                    >
                      {t.institution.acceptResponsibilityButton}
                    </button>
                  )}
                </div>
              </div>

              {/* Step 4 Technician assignment */}
              {isAccepted && !isAssigned && (
                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--clay)' }}>
                  <h4>{t.institution.dispatchTechnicianTitle}</h4>
                  <p className="muted" style={{ fontSize: '.88rem', margin: '4px 0 14px' }}>
                    {t.institution.dispatchTechnicianSubtitle}
                  </p>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch', flexWrap: 'wrap' }}>
                    <select
                      value={selectedTech}
                      onChange={(e) => {
                        setSelectedTech(e.target.value);
                        setTechName(e.target.options[e.target.selectedIndex].text);
                      }}
                      style={{ flex: '1 1 220px', width: '100%', minHeight: '46px', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px', boxSizing: 'border-box' }}
                    >
                      <option value="usr-tech-01">{t.institution.techOption1}</option>
                      <option value="usr-tech-02">{t.institution.techOption2}</option>
                    </select>
                    <button
                      className="btn"
                      style={{ flex: '1 1 140px', minHeight: '46px', borderColor: 'var(--water)', color: 'var(--water)' }}
                      onClick={() => handleAssign(inc.id)}
                    >
                      {t.institution.dispatchButton}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}