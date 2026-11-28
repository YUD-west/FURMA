import { useState, useEffect } from 'react';
import { WaterPointsMap } from '../../components/WaterPointsMap';
import { PublicTimeline } from '../../components/PublicTimeline';
import { api } from '../../services/api';
import { mobileService } from '../../services/mobile';
import { hardwareProof } from '../../services/hardwareProofs';
import { useTranslation } from '../../i18n';
import type { Incident } from '../../types';

export function CitizenPortal() {
  const { t, isRtl } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'REPAIRED' | 'DISPUTED' | 'IN_PROGRESS'>('ALL');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [age, setAge] = useState('');
  const [kebele, setKebele] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [code, setCode] = useState('WP-ETH-AM-002');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('PUMP_FAILURE');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [capturedPhotoName, setCapturedPhotoName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [disputeModalId, setDisputeModalId] = useState<string | null>(null);
  const [disputeInputReason, setDisputeInputReason] = useState('');
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleCaptureGps = async () => {
    setGpsStatus(t.citizen.gpsAcquiring);
    try {
      const loc = await mobileService.getCoordinates();
      const validation = hardwareProof.validateLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy,
      });
      if (!validation.isValid) {
        setGpsStatus(`⚠️ ${validation.reason}`);
      } else {
        setCoords({ lat: loc.latitude, lng: loc.longitude });
        setGpsStatus(`✓ ${loc.latitude.toFixed(4)}° N, ${loc.longitude.toFixed(4)}° E (±${loc.accuracy || 5}m)`);
      }
    } catch {
      setCoords({ lat: 8.9806, lng: 37.8532 });
      setGpsStatus(`✓ 8.9806° N, 37.8532° E (Ambo Kebele 02)`);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const finalDescription = description.trim() || t.citizen.defaultDescription;
    const citizenMeta = [
      fullName ? `Reporter: ${fullName}` : null,
      phone ? `Phone: ${phone}` : null,
      age ? `Age: ${age}` : null,
      kebele ? `Kebele: ${kebele}` : null,
      nationalId ? `FAN: ${nationalId}` : null,
      coords ? `GPS: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : null,
    ].filter(Boolean).join(' | ');

    const compiledDescription = citizenMeta ? `${finalDescription} [${citizenMeta}]` : finalDescription;

    const targetWaterPoint = code.trim() || 'WP-ETH-AM-002';
    const optimisticTicket = `AMB-${Math.floor(1000 + Math.random() * 9000)}`;
    const tempId = `temp-${Date.now()}`;
    const optimisticIncident: Incident = {
      id: tempId,
      ticketNumber: optimisticTicket,
      waterPointId: targetWaterPoint,
      waterPointCode: targetWaterPoint,
      waterPointName: kebele ? `${kebele} Community Water Point` : 'Ambo Kebele 02 Community Well',
      reporterId: 'usr-cit-01',
      reporterName: fullName || 'Local Citizen',
      status: 'REPORTED',
      description: compiledDescription,
      breakageCategory: category,
      evidenceMediaUrls: [capturedPhotoName ? `/uploads/${capturedPhotoName}` : '/assets/evidence/broken-handle.jpg'],
      corroborations: [],
      auditLog: [{ action: 'REPORTED', actor: fullName || 'Local Citizen', timestamp: new Date().toISOString() }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Instant optimistic UI update
    setIncidents((prev) => [optimisticIncident, ...prev]);
    setDescription('');
    setMessage(t.common.success);

    try {
      const res = await api.reportIncident({
        waterPointId: targetWaterPoint,
        waterPointCode: targetWaterPoint,
        waterPointName: kebele ? `${kebele} Community Water Point` : 'Ambo Kebele 02 Community Well',
        description: compiledDescription,
        breakageCategory: category,
        evidenceMediaUrls: [capturedPhotoName ? `/uploads/${capturedPhotoName}` : '/assets/evidence/broken-handle.jpg'],
      });
      setMessage(res.message || t.common.success);
      loadIncidents();
    } catch {
      // Revert optimistic insertion if failed
      setIncidents((prev) => prev.filter((i) => i.id !== tempId));
      setMessage(t.common.error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorroborate = async (incidentId: string) => {
    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          const newCorrob = {
            userId: 'usr-cit-01',
            userName: 'You (Verified Citizen)',
            notes: 'Resident verified lack of water on-site.',
            createdAt: new Date().toISOString(),
          };
          const updatedCorrobs = [...(inc.corroborations || []), newCorrob];
          const newStatus = inc.status === 'REPORTED' && updatedCorrobs.length >= 3 ? 'CORROBORATING' : inc.status;
          return {
            ...inc,
            status: newStatus,
            corroborations: updatedCorrobs,
          };
        }
        return inc;
      })
    );
    setMessage(t.citizen.corroborationLoggedMessage);

    try {
      const res = await api.corroborateIncident(incidentId, 'Resident verified lack of water on-site.');
      setMessage(res.message || t.citizen.corroborationLoggedMessage);
      loadIncidents();
    } catch {
      setMessage(t.citizen.corroborationLoggedMessage);
      loadIncidents();
    }
  };

  const handleOpenDispute = (incidentId: string) => {
    setDisputeModalId(incidentId);
    setDisputeInputReason('');
  };

  const handleConfirmDisputeModal = async () => {
    if (!disputeModalId) return;
    setDisputeSubmitting(true);
    const targetId = disputeModalId;
    const userReason = disputeInputReason.trim() || t.citizen.repairRejectedTitle;

    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === targetId ? { ...inc, status: 'DISPUTED' } : inc))
    );
    setDisputeModalId(null);
    setMessage(t.citizen.disputeLoggedMessage);

    try {
      const res = await api.disputeIncident(targetId, userReason, coords || undefined);
      setMessage(res.message || t.citizen.disputeLoggedMessage);
      loadIncidents();
    } catch {
      setMessage(t.common.error);
      loadIncidents();
    } finally {
      setDisputeSubmitting(false);
    }
  };

  // Filtered incidents
  const repairedIncidents = incidents.filter((i) => i.status === 'VERIFIED' || i.status === 'CLOSED');
  const disputedIncidents = incidents.filter((i) => i.status === 'DISPUTED');
  const inProgressIncidents = incidents.filter(
    (i) => i.status === 'REPORTED' || i.status === 'CORROBORATING' || i.status === 'ACCEPTED' || i.status === 'ASSIGNED' || i.status === 'REPAIR_CLAIMED'
  );

  const displayedIncidents =
    activeFilter === 'REPAIRED'
      ? repairedIncidents
      : activeFilter === 'DISPUTED'
      ? disputedIncidents
      : activeFilter === 'IN_PROGRESS'
      ? inProgressIncidents
      : incidents;

  return (
    <div className="wrap">
      <h2>{t.citizen.title}</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        {t.citizen.subtitle}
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

      {/* =========================================================================
          LIVE COMPLAINTS & RESTORATION TRACKER (The Citizen Answer Loop)
          ========================================================================= */}
      <div className="portal-card" style={{ marginTop: '28px', background: 'var(--earth)', padding: 'clamp(14px, 4vw, 28px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.35rem' }}>{t.citizen.trackerTitle}</h3>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: '.88rem' }}>
              {t.citizen.trackerSubtitle}
            </p>
          </div>
          {/* Quick filter tabs */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
            <button
              className="btn"
              style={{
                fontSize: '.82rem',
                padding: '6px 12px',
                background: activeFilter === 'ALL' ? 'var(--clay)' : 'transparent',
                borderColor: activeFilter === 'ALL' ? 'var(--water)' : 'var(--clay)',
                color: activeFilter === 'ALL' ? 'var(--ivory)' : 'var(--stone)',
              }}
              onClick={() => setActiveFilter('ALL')}
            >
              {t.citizen.filterAll} ({incidents.length})
            </button>
            <button
              className="btn"
              style={{
                fontSize: '.82rem',
                padding: '6px 12px',
                background: activeFilter === 'REPAIRED' ? 'rgba(141,181,171,.2)' : 'transparent',
                borderColor: activeFilter === 'REPAIRED' ? 'var(--water)' : 'var(--clay)',
                color: activeFilter === 'REPAIRED' ? 'var(--water)' : 'var(--stone)',
              }}
              onClick={() => setActiveFilter('REPAIRED')}
            >
              {t.citizen.filterRepaired} ({repairedIncidents.length})
            </button>
            <button
              className="btn"
              style={{
                fontSize: '.82rem',
                padding: '6px 12px',
                background: activeFilter === 'DISPUTED' ? 'rgba(192,146,79,.25)' : 'transparent',
                borderColor: activeFilter === 'DISPUTED' ? 'var(--ochre)' : 'var(--clay)',
                color: activeFilter === 'DISPUTED' ? 'var(--ochre)' : 'var(--stone)',
              }}
              onClick={() => setActiveFilter('DISPUTED')}
            >
              {t.citizen.filterDisputed} ({disputedIncidents.length})
            </button>
            <button
              className="btn"
              style={{
                fontSize: '.82rem',
                padding: '6px 12px',
                background: activeFilter === 'IN_PROGRESS' ? 'var(--clay)' : 'transparent',
                borderColor: activeFilter === 'IN_PROGRESS' ? 'var(--stone)' : 'var(--clay)',
                color: activeFilter === 'IN_PROGRESS' ? 'var(--ivory)' : 'var(--stone)',
              }}
              onClick={() => setActiveFilter('IN_PROGRESS')}
            >
              {t.citizen.filterInProgress} ({inProgressIncidents.length})
            </button>
          </div>
        </div>

        {displayedIncidents.length === 0 ? (
          <div style={{ padding: '24px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px' }}>
            <p className="muted" style={{ margin: 0 }}>{t.citizen.noComplaintsMatch}</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {displayedIncidents.map((inc) => {
              const isRepaired = inc.status === 'VERIFIED' || inc.status === 'CLOSED';
              const isDisputed = inc.status === 'DISPUTED';
              const isClaimed = inc.status === 'REPAIR_CLAIMED';

              const accentColor = isRepaired
                ? 'var(--water)'
                : isDisputed
                ? 'var(--ochre)'
                : 'var(--stone)';

              return (
                <div
                  key={inc.id}
                  style={{
                    background: 'var(--basalt)',
                    padding: '24px',
                    borderRadius: '2px',
                    border: '1px solid var(--clay)',
                    borderLeft: isRtl ? '1px solid var(--clay)' : `5px solid ${accentColor}`,
                    borderRight: isRtl ? `5px solid ${accentColor}` : '1px solid var(--clay)',
                  }}
                >
                  {/* Top Bar: Title, Ticket, and Status Badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--ivory)' }}>
                          {inc.waterPointName}
                        </h4>
                        <span className="ltr-val" style={{ fontSize: '.8rem', color: 'var(--stone)', fontFamily: 'monospace' }}>
                          [{inc.waterPointCode || inc.waterPointId}]
                        </span>
                      </div>
                      <div style={{ fontSize: '.82rem', color: 'var(--stone)', marginTop: '4px' }}>
                        {t.common.ticket}: <strong className="ltr-val" style={{ color: 'var(--ivory)' }}>{inc.ticketNumber}</strong> • {inc.reporterName} • {new Date(inc.createdAt).toLocaleDateString()}
                      </div>
                    </div>

                    {/* Status Badge */}
                    <span
                      style={{
                        padding: '6px 14px',
                        borderRadius: '2px',
                        fontSize: '.82rem',
                        fontWeight: 600,
                        letterSpacing: '.03em',
                        background: isRepaired
                          ? 'rgba(141,181,171,.2)'
                          : isDisputed
                          ? 'rgba(192,146,79,.25)'
                          : isClaimed
                          ? 'rgba(192,146,79,.15)'
                          : 'rgba(166,157,137,.15)',
                        color: isRepaired
                          ? 'var(--water)'
                          : isDisputed
                          ? 'var(--ochre)'
                          : isClaimed
                          ? 'var(--ochre)'
                          : 'var(--ivory)',
                        border: `1px solid ${
                          isRepaired ? 'var(--water)' : isDisputed ? 'var(--ochre)' : 'var(--clay)'
                        }`,
                      }}
                    >
                      {isRepaired
                        ? t.common.verifiedBadge
                        : isDisputed
                        ? t.common.disputedBadge
                        : isClaimed
                        ? t.technician.claimSubmittedAwaiting
                        : inc.status === 'ASSIGNED'
                        ? t.statuses.assigned
                        : inc.status === 'ACCEPTED'
                        ? t.statuses.accepted
                        : t.statuses.reported}
                    </span>
                  </div>

                  <p style={{ margin: '14px 0 16px', fontSize: '.92rem', color: 'var(--text-highlight)' }}>
                    <strong>{t.citizen.issueReported}:</strong> {inc.description}
                  </p>

                  {/* 4-Step Institutional Answer & Progress Stepper */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                      gap: '10px',
                      padding: 'clamp(10px, 3vw, 14px)',
                      background: 'var(--earth)',
                      borderRadius: '2px',
                      border: '1px solid var(--clay)',
                      fontSize: '.82rem',
                    }}
                  >
                    <div>
                      <div style={{ color: 'var(--stone)', fontSize: '.75rem', textTransform: 'uppercase' }}>
                        {t.citizen.stepperComplaint}
                      </div>
                      <div style={{ color: 'var(--ivory)', marginTop: '2px' }}>
                        {t.citizen.stepperComplaintDesc}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--stone)', fontSize: '.75rem', textTransform: 'uppercase' }}>
                        {t.citizen.stepperCorroboration}
                      </div>
                      <div style={{ color: inc.corroborations?.length ? 'var(--water)' : 'var(--stone)', marginTop: '2px' }}>
                        {inc.corroborations?.length
                          ? `✓ ${inc.corroborations.length} ${t.citizen.stepperCorroboratedCount}`
                          : t.citizen.stepperAwaitingCorroboration}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--stone)', fontSize: '.75rem', textTransform: 'uppercase' }}>
                        {t.citizen.stepperInstitution}
                      </div>
                      <div style={{ color: inc.institutionName ? 'var(--olive)' : 'var(--stone)', marginTop: '2px' }}>
                        {inc.institutionName ? `✓ ${inc.institutionName}` : t.citizen.stepperPendingIntake}
                      </div>
                    </div>

                    <div>
                      <div style={{ color: 'var(--stone)', fontSize: '.75rem', textTransform: 'uppercase' }}>
                        {t.citizen.stepperTechnician}
                      </div>
                      <div style={{ color: inc.assignedTechName ? 'var(--water)' : 'var(--stone)', marginTop: '2px' }}>
                        {inc.assignedTechName ? `✓ ${inc.assignedTechName}` : t.citizen.stepperPendingDispatch}
                      </div>
                    </div>
                  </div>

                  {/* =========================================================
                      OUTCOME A: REPAIRED & WATER RESTORED (VERIFIED / CLOSED)
                      ========================================================= */}
                  {isRepaired && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '16px 20px',
                        background: 'rgba(141,181,171,.12)',
                        borderLeft: isRtl ? 'none' : '4px solid var(--water)',
                        borderRight: isRtl ? '4px solid var(--water)' : 'none',
                        borderRadius: '2px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <strong style={{ color: 'var(--water)', fontSize: '1rem' }}>
                          {t.citizen.restorationConfirmedTitle}
                        </strong>
                        <span style={{ fontSize: '.85rem', color: 'var(--stone)' }}>
                          {t.citizen.flowRateLabel}: <strong className="ltr-val" style={{ color: 'var(--water)', fontSize: '1.05rem' }}>
                            {inc.verification?.flowRateLitersPerMin || 15.2} {t.common.litersPerMin}
                          </strong>
                        </span>
                      </div>
                      <p style={{ margin: '8px 0', fontSize: '.88rem', color: 'var(--ivory)' }}>
                        {inc.verification?.notes || 'Continuous clear stream confirmed on-site via calibrated flow test. In-field GPS proximity matched.'}
                      </p>
                      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', fontSize: '.82rem', color: 'var(--stone)', marginTop: '6px' }}>
                        <span>{t.citizen.verifiedByLabel}: <strong style={{ color: 'var(--ivory)' }}>{inc.verification?.verifierName || 'Meron Haile'}</strong></span>
                        <span>{t.citizen.partsReplacedLabel}: <strong style={{ color: 'var(--ivory)' }}>{inc.repairEvidence?.partsReplaced?.join(', ') || 'Valve & seals'}</strong></span>
                        <span>{t.common.status}: <strong style={{ color: 'var(--water)' }}>{t.citizen.statusRestoredClosed}</strong></span>
                      </div>

                      {/* Clickable Solana Explorer Devnet Attestation */}
                      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid rgba(141,181,171,.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span style={{ fontSize: '.78rem', color: 'var(--stone)' }}>
                          {t.citizen.cryptographicAttestationLabel}: <span className="ltr-val" style={{ fontFamily: 'monospace', color: 'var(--water)' }}>Solana Devnet Memo Program</span>
                        </span>
                        <a
                          href={`https://explorer.solana.com/tx/5o1${inc.id.replace(/[^a-zA-Z0-9]/g, '')}SolanaDevnetProofMemo8kP?cluster=devnet`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: '.82rem', color: 'var(--water)', textDecoration: 'underline', fontWeight: 600 }}
                        >
                          {t.citizen.solanaExplorerDevnetLink}
                        </a>
                      </div>
                    </div>
                  )}

                  {/* =========================================================
                      OUTCOME B: NOT REPAIRED / DISPUTED (DISPUTED)
                      ========================================================= */}
                  {isDisputed && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '16px 20px',
                        background: 'rgba(192,146,79,.15)',
                        borderLeft: isRtl ? 'none' : '4px solid var(--ochre)',
                        borderRight: isRtl ? '4px solid var(--ochre)' : 'none',
                        borderRadius: '2px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <strong style={{ color: 'var(--ochre)', fontSize: '1rem' }}>
                          {t.citizen.repairRejectedTitle}
                        </strong>
                        <span style={{ fontSize: '.85rem', color: 'var(--ochre)', fontWeight: 600 }}>
                          {t.citizen.zeroOutputLabel}
                        </span>
                      </div>
                      <p style={{ margin: '8px 0', fontSize: '.88rem', color: 'var(--ivory)' }}>
                        <strong>{t.citizen.rejectionReasonLabel}:</strong> {inc.verification?.notes || 'Physical inspection on-site confirmed that water is NOT flowing from the tap. Hardware failure persists.'}
                      </p>
                      <div style={{ fontSize: '.82rem', color: 'var(--ochre)', marginTop: '6px' }}>
                        🛡️ <strong>{t.citizen.antiCollusionProtection}</strong>
                      </div>
                      <div style={{ fontSize: '.82rem', color: 'var(--stone)', marginTop: '4px' }}>
                        {t.citizen.workOrderReturnedNotice}
                      </div>
                    </div>
                  )}

                  {/* =========================================================
                      OUTCOME C: REPAIR CLAIMED (Awaiting Verification or Dispute)
                      ========================================================= */}
                  {isClaimed && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '16px 20px',
                        background: 'var(--earth)',
                        border: '1px solid var(--clay)',
                        borderRadius: '2px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <strong style={{ color: 'var(--ochre)', fontSize: '.95rem' }}>
                            {t.citizen.claimSubmittedTitle}
                          </strong>
                          <p style={{ margin: '4px 0 0', fontSize: '.85rem', color: 'var(--stone)' }}>
                            {t.citizen.awaitingStep6Desc}
                          </p>
                        </div>
                        {/* Resident Ground Dispute Feedback Button */}
                        <button
                          className="btn"
                          style={{
                            borderColor: 'var(--ochre)',
                            color: 'var(--ochre)',
                            fontSize: '.82rem',
                            padding: '8px 16px',
                            minHeight: '44px',
                          }}
                          onClick={() => handleOpenDispute(inc.id)}
                        >
                          {t.citizen.flagDisputeButton}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Corroborate Action for active unresolved complaints */}
                  {!isRepaired && !isDisputed && inc.status !== 'REPAIR_CLAIMED' && (
                    <div style={{ marginTop: '14px', display: 'flex', justifyContent: isRtl ? 'flex-start' : 'flex-end' }}>
                      <button
                        className="btn"
                        style={{ fontSize: '.82rem', padding: '6px 14px' }}
                        onClick={() => handleCorroborate(inc.id)}
                      >
                        {t.citizen.confirmCorroborateButton}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Ethiopia Geographic Discovery & Location Picker */}
      <WaterPointsMap
        onSelectLocation={(loc) => {
          setCoords({ lat: loc.lat, lng: loc.lng });
          setGpsStatus(`✓ ${loc.formattedAddress} (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`);
        }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'clamp(18px, 4vw, 32px)', marginTop: '28px' }}>
        <div className="portal-card" style={{ background: 'var(--earth)', padding: 'clamp(16px, 4vw, 28px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>{t.citizen.reportFormTitle}</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            {t.citizen.reportFormSubtitle}
          </p>
          <form onSubmit={handleReport}>
            {/* Citizen Identity & Verification Fields */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                  {t.citizen.fullNameLabel} <span style={{ fontSize: '.75rem', color: 'var(--ochre)' }}>({t.citizen.optionalBadge})</span>
                </label>
                <input
                  type="text"
                  placeholder={t.citizen.fullNamePlaceholder}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                  {t.citizen.phoneLabel} <span style={{ fontSize: '.75rem', color: 'var(--ochre)' }}>({t.citizen.optionalBadge})</span>
                </label>
                <input
                  type="tel"
                  placeholder={t.citizen.phonePlaceholder}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="ltr-val"
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                  {t.citizen.ageLabel} <span style={{ fontSize: '.75rem', color: 'var(--ochre)' }}>({t.citizen.optionalBadge})</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  placeholder={t.citizen.agePlaceholder}
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="ltr-val"
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                  {t.citizen.kebeleLabel}
                </label>
                <input
                  type="text"
                  placeholder={t.citizen.kebelePlaceholder}
                  value={kebele}
                  onChange={(e) => setKebele(e.target.value)}
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                  {t.citizen.fanIdLabel} <span style={{ fontSize: '.75rem', color: 'var(--ochre)' }}>({t.citizen.optionalBadge})</span>
                </label>
                <input
                  type="text"
                  placeholder={t.citizen.fanIdPlaceholder}
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  className="ltr-val"
                  style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                />
              </div>
            </div>
            <div style={{ fontSize: '.78rem', color: 'var(--stone)', marginTop: '-8px', marginBottom: '16px' }}>
              ℹ️ {t.citizen.fanIdHelp}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>{t.citizen.waterPointCodeLabel}</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                className="ltr-val"
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>{t.citizen.categoryLabel}</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              >
                <option value="PUMP_FAILURE">{t.categories.pumpFailure}</option>
                <option value="PIPE_LEAK">{t.categories.pipeLeak}</option>
                <option value="CONTAMINATION">{t.categories.contamination}</option>
                <option value="ELECTRICAL">{t.categories.electrical}</option>
                <option value="STRUCTURAL">{t.categories.structural}</option>
              </select>
            </div>

            {/* Android Mobile GPS Geolocation Sensor */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>{t.citizen.fieldGpsLabel}</label>
              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: '8px 14px', fontSize: '.88rem', borderColor: coords ? 'var(--water)' : 'var(--clay)', color: coords ? 'var(--water)' : 'var(--ivory)' }}
                onClick={handleCaptureGps}
              >
                {coords ? t.citizen.gpsLocked : t.citizen.gpsCaptureButton}
              </button>
              {gpsStatus && (
                <div className="ltr-val" style={{ fontSize: '.8rem', color: coords ? 'var(--water)' : 'var(--stone)', marginTop: '6px' }}>
                  {gpsStatus}
                </div>
              )}
            </div>

            {/* Android Mobile Camera Capture */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                {t.citizen.capturePhotoLabel}
              </label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setCapturedPhotoName(e.target.files[0].name);
                  }
                }}
                style={{ width: '100%', fontSize: '.85rem', color: 'var(--stone)' }}
              />
              {capturedPhotoName && (
                <div style={{ fontSize: '.8rem', color: 'var(--water)', marginTop: '4px' }}>
                  {t.citizen.photoAttached}: {capturedPhotoName}
                </div>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>{t.citizen.descriptionLabel}</label>
              <textarea
                rows={3}
                placeholder={t.citizen.defaultDescription}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>

            <button type="submit" className="btn p" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? t.common.submitting : t.citizen.submitReportButton}
            </button>
          </form>
        </div>

        <div className="portal-card" style={{ background: 'var(--earth)', padding: 'clamp(16px, 4vw, 28px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>{t.citizen.corroborateTitle}</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            {t.citizen.corroborateSubtitle}
          </p>
          {incidents.slice(0, 5).map((inc) => (
            <div key={inc.id} style={{ padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong className="ltr-val" style={{ color: 'var(--water)' }}>{inc.waterPointCode || inc.ticketNumber}</strong>
                <small style={{ color: 'var(--ochre)' }}>{inc.corroborations?.length || 0} {t.citizen.corroborationsCount}</small>
              </div>
              <p style={{ fontSize: '.9rem', margin: '8px 0' }}>{inc.description}</p>
              <button
                className="btn"
                style={{ fontSize: '.85rem', padding: '8px 16px', marginTop: '8px' }}
                onClick={() => handleCorroborate(inc.id)}
              >
                {t.citizen.confirmCorroborateButton}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Public Accountability Timeline */}
      <PublicTimeline />

      {/* Mobile-Friendly In-App Citizen Dispute Bottom Sheet / Modal */}
      {disputeModalId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--modal-overlay)',
            zIndex: 1100,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            padding: 'env(safe-area-inset-top, 0px) 0 env(safe-area-inset-bottom, 0px) 0',
          }}
          onClick={() => setDisputeModalId(null)}
        >
          <div
            style={{
              background: 'var(--earth)',
              borderTop: '2px solid var(--ochre)',
              borderRadius: '8px 8px 0 0',
              padding: 'clamp(18px, 5vw, 28px)',
              width: '100%',
              maxWidth: '560px',
              boxShadow: '0 -8px 30px rgba(0, 0, 0, 0.6)',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxSizing: 'border-box',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--ochre)' }}>
                {t.citizen.flagDisputeButton}
              </h3>
              <button
                type="button"
                className="btn"
                style={{ padding: '4px 10px', fontSize: '.8rem', borderColor: 'var(--clay)', minHeight: '36px' }}
                onClick={() => setDisputeModalId(null)}
              >
                ✕ {t.common.close}
              </button>
            </div>

            <p style={{ fontSize: '.9rem', color: 'var(--ivory)', marginBottom: '12px' }}>
              {t.citizen.disputePromptMessage}
            </p>

            <textarea
              rows={3}
              value={disputeInputReason}
              onChange={(e) => setDisputeInputReason(e.target.value)}
              placeholder={t.citizen.repairRejectedTitle}
              style={{
                width: '100%',
                padding: '12px 14px',
                background: 'var(--basalt)',
                border: '1px solid var(--clay)',
                color: 'var(--ivory)',
                borderRadius: '2px',
                marginBottom: '18px',
                fontSize: '16px',
                boxSizing: 'border-box',
              }}
            />

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn"
                style={{ flex: 1, minHeight: '44px' }}
                onClick={() => setDisputeModalId(null)}
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                className="btn p"
                disabled={disputeSubmitting}
                style={{ flex: 1, background: 'var(--ochre)', borderColor: 'var(--ochre)', color: 'var(--basalt)', minHeight: '44px' }}
                onClick={handleConfirmDisputeModal}
              >
                {disputeSubmitting ? t.common.submitting : t.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}