import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import type { Incident } from '../../types';

export function InstitutionPortal() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedTech, setSelectedTech] = useState('usr-tech-01');
  const [techName, setTechName] = useState('Desta Alemayehu (Certified Pump Tech)');
  const [message, setMessage] = useState<string | null>(null);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleAccept = async (incidentId: string) => {
    try {
      const res = await api.acceptResponsibility(incidentId, 'Ambo Water & Energy Bureau');
      setMessage(res.message || 'Responsibility accepted!');
      loadIncidents();
    } catch {
      setMessage('Failed to accept responsibility.');
    }
  };

  const handleAssign = async (incidentId: string) => {
    try {
      const res = await api.assignTechnician(incidentId, selectedTech, techName);
      setMessage(res.message || 'Technician dispatched!');
      loadIncidents();
    } catch {
      setMessage('Failed to assign technician.');
    }
  };

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Institution & Utility Governance Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 3 & 4: Formally accept responsibility for incidents you own and dispatch certified technicians.
      </p>

      {message && (
        <div style={{ marginTop: '20px', padding: '12px 16px', background: 'rgba(141,181,171,.15)', borderLeft: '4px solid var(--water)', color: 'var(--water)', borderRadius: '2px' }}>
          {message}
        </div>
      )}

      <div style={{ marginTop: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {incidents.map((inc) => {
          const isAccepted = inc.status === 'ACCEPTED' || inc.status === 'ASSIGNED' || inc.status === 'REPAIR_CLAIMED' || inc.status === 'VERIFIED';
          const isAssigned = inc.status === 'ASSIGNED' || inc.status === 'REPAIR_CLAIMED' || inc.status === 'VERIFIED';

          return (
            <div key={inc.id} style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                <div>
                  <span style={{ fontSize: '.8rem', color: 'var(--ochre)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
                    Status: {inc.status}
                  </span>
                  <h3 style={{ marginTop: '6px' }}>{inc.waterPointName} ({inc.ticketNumber})</h3>
                  <p className="muted" style={{ margin: '6px 0' }}>
                    {inc.description} • Corroborated by {inc.corroborations?.length || 0} residents
                  </p>
                  {inc.institutionName && (
                    <div style={{ fontSize: '.85rem', color: 'var(--stone)', marginTop: '4px' }}>
                      Responsible Entity: <strong style={{ color: 'var(--ivory)' }}>{inc.institutionName}</strong>
                    </div>
                  )}
                  {inc.assignedTechName && (
                    <div style={{ fontSize: '.85rem', color: 'var(--stone)', marginTop: '2px' }}>
                      Assigned Tech: <strong style={{ color: 'var(--water)' }}>{inc.assignedTechName}</strong>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  {!isAccepted && (
                    <button
                      className="btn p"
                      onClick={() => handleAccept(inc.id)}
                    >
                      Step 3: Accept Responsibility By Name
                    </button>
                  )}
                </div>
              </div>

              {/* Step 4 Technician assignment */}
              {isAccepted && !isAssigned && (
                <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--clay)' }}>
                  <h4>Step 4: Dispatch Certified Technician</h4>
                  <p className="muted" style={{ fontSize: '.88rem', margin: '4px 0 14px' }}>
                    Bind a certified repair technician to this work order.
                  </p>
                  <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <select
                      value={selectedTech}
                      onChange={(e) => {
                        setSelectedTech(e.target.value);
                        setTechName(e.target.options[e.target.selectedIndex].text);
                      }}
                      style={{ padding: '10px 16px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                    >
                      <option value="usr-tech-01">Desta Alemayehu (Certified Pump Tech #ET-482)</option>
                      <option value="usr-tech-02">Bekele Tadesse (Electrical & Solar #ET-912)</option>
                    </select>
                    <button
                      className="btn"
                      style={{ borderColor: 'var(--water)', color: 'var(--water)' }}
                      onClick={() => handleAssign(inc.id)}
                    >
                      Dispatch Technician (Step 4)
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
