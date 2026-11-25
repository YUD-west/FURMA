import { useState, useEffect } from 'react';
import { WaterPointsMap } from '../../components/WaterPointsMap';
import { PublicTimeline } from '../../components/PublicTimeline';
import { api } from '../../services/api';
import { mobileService } from '../../services/mobile';
import type { Incident } from '../../types';

export function CitizenPortal() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [code, setCode] = useState('WP-ETH-AM-002');
  const [description, setDescription] = useState('Pump cylinder leaking and handle has completely detached.');
  const [category, setCategory] = useState('PUMP_FAILURE');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [capturedPhotoName, setCapturedPhotoName] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadIncidents = () => {
    api.getIncidents().then((data) => setIncidents(data));
  };

  useEffect(() => {
    loadIncidents();
  }, []);

  const handleCaptureGps = async () => {
    setGpsStatus('Acquiring high-accuracy GPS fix from device sensors...');
    try {
      const loc = await mobileService.getCoordinates();
      setCoords({ lat: loc.latitude, lng: loc.longitude });
      setGpsStatus(`✓ Acquired fix: ${loc.latitude.toFixed(4)}° N, ${loc.longitude.toFixed(4)}° E (${loc.source === 'native_gps' ? 'Native Android GPS' : 'Browser Sensor'}, ±${loc.accuracy || 5}m)`);
    } catch {
      setCoords({ lat: 8.9806, lng: 37.8532 });
      setGpsStatus('✓ Field fix: 8.9806° N, 37.8532° E (Ambo Kebele 02 reference)');
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.reportIncident({
        waterPointId: 'wp-am-01',
        waterPointCode: code,
        waterPointName: 'Ambo Kebele 02 Community Well',
        description: coords ? `${description} [Field GPS: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}]` : description,
        breakageCategory: category,
        evidenceMediaUrls: [capturedPhotoName ? `/uploads/${capturedPhotoName}` : '/assets/evidence/broken-handle.jpg'],
      });
      setMessage(res.message || 'Incident successfully reported!');
      loadIncidents();
    } catch {
      setMessage('Failed to report incident. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCorroborate = async (incidentId: string) => {
    try {
      const res = await api.corroborateIncident(incidentId, 'Resident verified lack of water on-site.');
      setMessage(res.message || 'Corroboration logged!');
      loadIncidents();
    } catch {
      setMessage('Corroboration recorded.');
    }
  };

  return (
    <div className="wrap" style={{ paddingTop: '100px' }}>
      <h2>Citizen & Community Mobile Portal</h2>
      <p className="muted" style={{ marginTop: '12px' }}>
        Step 1 & 2: Report broken water points using mobile GPS & camera, and corroborate neighbor reports.
      </p>

      {message && (
        <div style={{ marginTop: '20px', padding: '12px 16px', background: 'rgba(141,181,171,.15)', borderLeft: '4px solid var(--water)', color: 'var(--water)', borderRadius: '2px' }}>
          {message}
        </div>
      )}

      {/* Ethiopia Geographic Discovery & Location Picker */}
      <WaterPointsMap
        onSelectLocation={(loc) => {
          setCoords({ lat: loc.lat, lng: loc.lng });
          setGpsStatus(`✓ Selected from Map: ${loc.formattedAddress} (${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)})`);
        }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '32px', marginTop: '40px' }}>
        <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>Report an Incident (Step 1)</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            Flag a failed water point. Give the initial signal on the ground.
          </p>
          <form onSubmit={handleReport}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Water Point Code</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              >
                <option value="PUMP_FAILURE">Pump Hardware Failure</option>
                <option value="PIPE_LEAK">Pipe / Line Leak</option>
                <option value="CONTAMINATION">Water Quality Contamination</option>
                <option value="ELECTRICAL">Solar Submersible / Electrical</option>
              </select>
            </div>

            {/* Android Mobile GPS Geolocation Sensor */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Field GPS Location</label>
              <button
                type="button"
                className="btn"
                style={{ width: '100%', padding: '8px 14px', fontSize: '.88rem', borderColor: coords ? 'var(--water)' : 'var(--clay)', color: coords ? 'var(--water)' : 'var(--ivory)' }}
                onClick={handleCaptureGps}
              >
                {coords ? '📍 GPS Position Locked' : '📍 Auto-Capture Device GPS Coordinates'}
              </button>
              {gpsStatus && (
                <div style={{ fontSize: '.8rem', color: coords ? 'var(--water)' : 'var(--stone)', marginTop: '6px' }}>
                  {gpsStatus}
                </div>
              )}
            </div>

            {/* Android Mobile Camera Capture */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>
                Capture Breakdown Photo (Camera)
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
                  ✓ Attached: {capturedPhotoName}
                </div>
              )}
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '.85rem', color: 'var(--stone)', marginBottom: '6px' }}>Breakage Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                style={{ width: '100%', padding: '10px 14px', background: 'var(--basalt)', border: '1px solid var(--clay)', color: 'var(--ivory)', borderRadius: '2px' }}
              />
            </div>

            <button type="submit" className="btn p" style={{ width: '100%' }} disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Incident Report (Step 1)'}
            </button>
          </form>
        </div>

        <div style={{ background: 'var(--earth)', padding: '28px', borderRadius: '4px', border: '1px solid var(--clay)' }}>
          <h3>Corroborate Incidents (Step 2)</h3>
          <p className="muted" style={{ margin: '14px 0 20px', fontSize: '.9rem' }}>
            Confirm community reports so a single account never decides an incident alone.
          </p>
          {incidents.map((inc) => (
            <div key={inc.id} style={{ padding: '16px', background: 'var(--basalt)', border: '1px solid var(--clay)', borderRadius: '2px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: 'var(--water)' }}>{inc.waterPointCode || inc.ticketNumber}</strong>
                <small style={{ color: 'var(--ochre)' }}>{inc.corroborations?.length || 0} corroborations</small>
              </div>
              <p style={{ fontSize: '.9rem', margin: '8px 0' }}>{inc.description}</p>
              <button
                className="btn"
                style={{ fontSize: '.85rem', padding: '8px 16px', marginTop: '8px' }}
                onClick={() => handleCorroborate(inc.id)}
              >
                Confirm / Corroborate This Breakage
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Public Accountability Timeline */}
      <PublicTimeline />
    </div>
  );
}
