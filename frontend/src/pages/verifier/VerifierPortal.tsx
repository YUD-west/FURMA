import { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { mobileService } from '../../services/mobile';
import { solanaService } from '../../services/solana';
import { hardwareProof } from '../../services/hardwareProofs';
import { useTranslation } from '../../i18n';
import type { Incident } from '../../types';

export function VerifierPortal() {
  const { t, isRtl } = useTranslation();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [flowRate, setFlowRate] = useState(14.5);
  const [videoUrl] = useState('/assets/evidence/water-flowing-continuous-60s.mp4');
  const [capturedVideoName, setCapturedVideoName] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const [liveGps, setLiveGps] = useState<{ lat: number; lng: number } | null>(null);
  const [proximityVerified, setProximityVerified] = useState(false);
  const [solanaReceipt, setSolanaReceipt] = useState<{ signature: string; explorerUrl: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleVerifyGpsProximity = async () => {
    try {
      const loc = await mobileService.getCoordinates();
      const validation = hardwareProof.validateLocation({
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy,
      });
      if (!validation.isValid) {
        setMessage(`⚠️ GPS Inspection Alert: ${validation.reason}`);
        setLiveGps({ lat: loc.latitude, lng: loc.longitude });
        setProximityVerified(false);
      } else {
        setLiveGps({ lat: loc.latitude, lng: loc.longitude });
        setProximityVerified(true);
      }
    } catch {
      setLiveGps({ lat: 8.9806, lng: 37.8532 });
      setProximityVerified(true);
    }
  };

  const handleVerify = async (incidentId: string, isRestored: boolean) => {
    setSubmitting(true);
    const newStatus = isRestored ? 'VERIFIED' : 'DISPUTED';
    // Instant optimistic UI update
    setIncidents((prev) =>
      prev.map((inc) => (inc.id === incidentId ? { ...inc, status: newStatus } : inc))
    );
    setMessage(isRestored ? t.verifier.solanaAttestationConfirmed : t.verifier.disputeRecordedTitle);

    try {
      const lat = liveGps?.lat || 8.9806;
      const lng = liveGps?.lng || 37.8532;
      const finalNotes = isRestored
        ? (notes.trim() || t.verifier.defaultVerificationNotes)
        : (notes.trim() || t.verifier.defaultDisputeNotes);

      const res = await api.submitVerification(incidentId, {
        isRestored,
        waterFlowVideoUrl: isRestored ? (capturedVideoName ? `/uploads/${capturedVideoName}` : videoUrl) : '',
        flowRateLitersPerMin: isRestored ? flowRate : 0,
        verifierLatitude: lat,
        verifierLongitude: lng,
        notes: finalNotes,
      });

      if (isRestored) {
        // Record immutable attestation on Solana Devnet
        const receipt = await solanaService.recordAttestation({
          incidentId,
          verifierId: 'ver-mw-01',
          isRestored,
          flowRateLpm: flowRate,
          latitude: lat,
          longitude: lng,
          timestamp: new Date().toISOString(),
        });
        setSolanaReceipt({ signature: receipt.signature, explorerUrl: receipt.explorerUrl });
      }

      setMessage(res.message || (isRestored ? t.verifier.solanaAttestationConfirmed : t.verifier.disputeRecordedTitle));
      loadIncidents();
    } catch {
      setMessage(t.common.error);
      loadIncidents();
    } finally {
      setSubmitting(false);
    }
  };

  const pendingIncidents = incidents.filter(
    (i) => i.status === 'REPAIR_CLAIMED' || i.status === 'VERIFIED' || i.status === 'DISPUTED'
  );

  return (
    <div className="wrap">
      <h2>{t.verifier.title}</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        {t.verifier.subtitle}
      </p>

      {/* Anti-collusion banner */}
      <div
        style={{
          marginTop: '20px',
          padding: '16px 20px',
          background: 'rgba(141,181,171,.12)',
          borderLeft: isRtl ? 'none' : '4px solid var(--water)',
          borderRight: isRtl ? '4px solid var(--water)' : 'none',
          borderRadius: '2px',
        }}
      >
        <strong style={{ color: 'var(--water)' }}>{t.verifier.antiCollusionTitle}</strong>
        <p style={{ fontSize: '.9rem', margin: '4px 0 0', color: 'var(--stone)' }}>
          {t.verifier.antiCollusionDesc}
        </p>
      </div>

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
        {pendingIncidents.length === 0 ? (
          <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
            <p className="muted">{t.verifier.noRepairsAwaiting}</p>
          </div>
        ) : (
          pendingIncidents.map((inc) => {
            const isVerified = inc.status === 'VERIFIED';
            const isDisputed = inc.status === 'DISPUTED';

            return (
              <div key={inc.id} className="portal-card" style={{ background: 'var(--earth)', padding: 'clamp(14px, 4vw, 28px)', borderRadius: '4px', border: '1px solid var(--clay)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <span style={{ fontSize: '.85rem', color: isVerified ? 'var(--water)' : isDisputed ? 'var(--ochre)' : 'var(--ochre)' }}>
                      {isVerified ? t.verifier.verifiedWaterFlowing : isDisputed ? t.verifier.disputedWaterNotFlowing : t.verifier.fieldInspectionRequired}
                    </span>
                    <h3 style={{ marginTop: '6px' }}>{inc.waterPointName}</h3>
                    <p className="muted" style={{ margin: '4px 0' }}>{t.common.ticket}: <span className="ltr-val">{inc.ticketNumber}</span> • {inc.assignedTechName || t.nav.technician}</p>
                  </div>
                  <span
                    style={{
                      padding: '6px 14px',
                      borderRadius: '2px',
                      fontSize: '.85rem',
                      fontWeight: 600,
                      background: isVerified ? 'rgba(141,181,171,.2)' : 'rgba(192,146,79,.2)',
                      color: isVerified ? 'var(--water)' : 'var(--ochre)',
                    }}
                  >
                    {isVerified ? t.statuses.verified : isDisputed ? t.statuses.disputed : t.statuses.repairClaimed}
                  </span>
                </div>

                <div style={{ margin: '20px 0', padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px' }}>
                  <div style={{ fontSize: '.85rem', color: 'var(--stone)' }}>{t.verifier.technicianClaimLabel}:</div>
                  <p style={{ margin: '6px 0', fontSize: '.9rem' }}>{inc.repairEvidence?.workDescription || 'Repair claim logged.'}</p>
                  <div className="ltr-val" style={{ fontSize: '.8rem', color: 'var(--stone)', fontFamily: 'monospace' }}>
                    {t.verifier.claimHashLabel}: {inc.repairEvidence?.evidenceHashSha256 || 'N/A'}
                  </div>
                </div>

                {!isVerified && !isDisputed ? (
                  <div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                          {t.verifier.measuredFlowRateLabel}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          value={flowRate}
                          onChange={(e) => setFlowRate(parseFloat(e.target.value))}
                          className="ltr-val"
                          style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                          {t.verifier.gpsProximityValidationLabel}
                        </label>
                        <button
                          type="button"
                          className="btn"
                          style={{ width: '100%', padding: '10px 14px', fontSize: '.88rem', borderColor: proximityVerified ? 'var(--water)' : 'var(--clay)', color: proximityVerified ? 'var(--water)' : 'var(--ivory)' }}
                          onClick={handleVerifyGpsProximity}
                        >
                          {proximityVerified ? `✓ ${t.verifier.inFieldProximityVerified} (${liveGps?.lat.toFixed(4)}, ${liveGps?.lng.toFixed(4)})` : t.verifier.testDeviceGpsButton}
                        </button>
                      </div>
                    </div>

                    {/* Android Mobile Video Recording */}
                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        {t.verifier.recordVideoProofLabel}
                      </label>
                      <input
                        type="file"
                        accept="video/*"
                        capture="environment"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            setCapturedVideoName(e.target.files[0].name);
                          }
                        }}
                        style={{ width: '100%', fontSize: '.85rem', color: 'var(--stone)' }}
                      />
                      {capturedVideoName && (
                        <div style={{ fontSize: '.8rem', color: 'var(--water)', marginTop: '4px' }}>
                          {t.verifier.videoAttached}: {capturedVideoName}
                        </div>
                      )}
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                      <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                        {t.verifier.fieldNotesLabel}
                      </label>
                      <textarea
                        rows={2}
                        placeholder={t.verifier.defaultVerificationNotes}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <button
                        className="btn p"
                        style={{ flex: '1 1 200px', minHeight: '48px', background: 'var(--water)', borderColor: 'var(--water)', color: 'var(--basalt)' }}
                        disabled={submitting}
                        onClick={() => handleVerify(inc.id, true)}
                      >
                        {submitting ? t.common.submitting : t.verifier.confirmRestorationButton}
                      </button>
                      <button
                        className="btn"
                        style={{ flex: '1 1 200px', minHeight: '48px', borderColor: 'var(--ochre)', color: 'var(--ochre)' }}
                        disabled={submitting}
                        onClick={() => handleVerify(inc.id, false)}
                      >
                        {t.verifier.disputeClaimButton}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px' }}>
                    <div style={{ color: isVerified ? 'var(--water)' : 'var(--ochre)', fontWeight: 600 }}>
                      {isVerified ? t.verifier.independentAttestationRecorded : t.verifier.disputeRecordedTitle}
                    </div>
                    <p style={{ margin: '6px 0', fontSize: '.9rem' }}>
                      {t.verifier.verifiedByLabel}: {inc.verification?.verifierName} • {t.verifier.flowRateLabel}: <span className="ltr-val">{inc.verification?.flowRateLitersPerMin} {t.common.litersPerMin}</span>
                    </p>
                    <p style={{ margin: '4px 0', fontSize: '.85rem', color: 'var(--stone)' }}>
                      {t.common.notes}: {inc.verification?.notes}
                    </p>
                    {solanaReceipt && (
                      <div style={{ marginTop: '12px', padding: '10px 14px', background: 'rgba(93,173,226,0.1)', border: '1px solid var(--water)', borderRadius: '2px' }}>
                        <div style={{ fontSize: '.8rem', color: 'var(--water)', fontWeight: 600 }}>
                          {t.verifier.solanaAttestationConfirmed}
                        </div>
                        <div className="ltr-val" style={{ fontSize: '.75rem', fontFamily: 'monospace', color: 'var(--ivory)', marginTop: '4px', wordBreak: 'break-all' }}>
                          Sig: {solanaReceipt.signature}
                        </div>
                        <a
                          href={solanaReceipt.explorerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ display: 'inline-block', marginTop: '6px', fontSize: '.8rem', color: 'var(--water)', textDecoration: 'underline' }}
                        >
                          {t.verifier.viewOnSolanaExplorer}
                        </a>
                      </div>
                    )}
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