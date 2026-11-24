import { useState } from 'react';
import type { WaterPoint } from '../types';

interface MapPin extends WaterPoint {
  x: number; // Percentage coordinate on map canvas (0-100)
  y: number; // Percentage coordinate on map canvas (0-100)
  activeIncident?: string;
  incidentStatus?: 'REPORTED' | 'REPAIR_CLAIMED' | 'VERIFIED';
}

const MOCK_WATER_POINTS: MapPin[] = [
  {
    id: 'wp-am-01',
    name: 'Ambo Kebele 02 Community Well',
    code: 'WP-ETH-AM-002',
    region: 'Oromia',
    woreda: 'Ambo',
    kebele: 'Kebele 02',
    latitude: 8.9806,
    longitude: 37.8532,
    hardwareType: 'Afridev Handpump',
    functionalState: 'NON_FUNCTIONAL',
    x: 48,
    y: 52,
    activeIncident: 'FURMA-2026-001',
    incidentStatus: 'REPAIR_CLAIMED',
  },
  {
    id: 'wp-gd-05',
    name: 'Guder River Gravity Scheme',
    code: 'WP-ETH-GD-005',
    region: 'Oromia',
    woreda: 'Toke Kutaye',
    kebele: 'Guder 01',
    latitude: 8.9667,
    longitude: 37.7667,
    hardwareType: 'Solar Submersible Pump',
    functionalState: 'FUNCTIONAL',
    x: 35,
    y: 55,
  },
  {
    id: 'wp-am-03',
    name: 'Senkele Protected Spring',
    code: 'WP-ETH-AM-003',
    region: 'Oromia',
    woreda: 'Ambo',
    kebele: 'Senkele',
    latitude: 8.9512,
    longitude: 37.8211,
    hardwareType: 'Protected Spring Catchment',
    functionalState: 'NON_FUNCTIONAL',
    x: 54,
    y: 65,
    activeIncident: 'FURMA-2026-002',
    incidentStatus: 'REPORTED',
  },
  {
    id: 'wp-am-04',
    name: 'Awaro Community Borehole',
    code: 'WP-ETH-AM-004',
    region: 'Oromia',
    woreda: 'Ambo',
    kebele: 'Awaro',
    latitude: 9.0124,
    longitude: 37.8922,
    hardwareType: 'India Mark II Handpump',
    functionalState: 'FUNCTIONAL',
    x: 62,
    y: 40,
    incidentStatus: 'VERIFIED',
  },
];

export function WaterPointsMap() {
  const [selectedPoint, setSelectedPoint] = useState<MapPin | null>(MOCK_WATER_POINTS[0]);
  const [filter, setFilter] = useState<'ALL' | 'FUNCTIONAL' | 'BROKEN'>('ALL');

  const filteredPoints = MOCK_WATER_POINTS.filter((p) => {
    if (filter === 'FUNCTIONAL') return p.functionalState === 'FUNCTIONAL';
    if (filter === 'BROKEN') return p.functionalState !== 'FUNCTIONAL';
    return true;
  });

  return (
    <div style={{ background: 'var(--earth)', border: '1px solid var(--clay)', borderRadius: '4px', padding: '24px', marginTop: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
        <div>
          <h3 style={{ fontSize: '1.4rem', margin: 0 }}>Regional Water Points Geographic Map</h3>
          <p className="muted" style={{ fontSize: '.88rem', margin: '4px 0 0' }}>
            Live geospatial health tracker across Ambo & West Shewa water points
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn"
            style={{ padding: '6px 12px', fontSize: '.82rem', background: filter === 'ALL' ? 'var(--ivory)' : 'transparent', color: filter === 'ALL' ? 'var(--basalt)' : 'var(--ivory)' }}
            onClick={() => setFilter('ALL')}
          >
            All Points ({MOCK_WATER_POINTS.length})
          </button>
          <button
            className="btn"
            style={{ padding: '6px 12px', fontSize: '.82rem', background: filter === 'BROKEN' ? 'var(--ochre)' : 'transparent', color: filter === 'BROKEN' ? 'var(--basalt)' : 'var(--ivory)' }}
            onClick={() => setFilter('BROKEN')}
          >
            Needs Repair
          </button>
          <button
            className="btn"
            style={{ padding: '6px 12px', fontSize: '.82rem', background: filter === 'FUNCTIONAL' ? 'var(--water)' : 'transparent', color: filter === 'FUNCTIONAL' ? 'var(--basalt)' : 'var(--ivory)' }}
            onClick={() => setFilter('FUNCTIONAL')}
          >
            Flowing
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 300px', gap: '20px' }}>
        {/* Interactive Map Visual */}
        <div
          style={{
            position: 'relative',
            height: '380px',
            background: 'radial-gradient(130% 90% at 50% 50%, #201c15, #14120e)',
            borderRadius: '4px',
            overflow: 'hidden',
            border: '1px solid var(--clay)',
          }}
        >
          {/* Subtle topographic grid */}
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.15 }} xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--stone)" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
            {/* Contours */}
            <circle cx="50%" cy="50%" r="140" fill="none" stroke="var(--stone)" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="50%" cy="50%" r="90" fill="none" stroke="var(--stone)" strokeWidth="1" strokeDasharray="4 6" />
          </svg>

          {/* Region Label */}
          <div style={{ position: 'absolute', top: '14px', left: '16px', color: 'var(--stone)', fontSize: '.78rem', textTransform: 'uppercase', letterSpacing: '.1em' }}>
            Oromia Region • West Shewa Zone
          </div>

          {/* Map Pins */}
          {filteredPoints.map((pin) => {
            const isSelected = selectedPoint?.id === pin.id;
            const isBroken = pin.functionalState !== 'FUNCTIONAL';
            const isClaimed = pin.incidentStatus === 'REPAIR_CLAIMED';

            let pinColor = 'var(--water)';
            if (isClaimed) pinColor = 'var(--ochre)';
            else if (isBroken) pinColor = '#e06c75';

            return (
              <button
                key={pin.id}
                onClick={() => setSelectedPoint(pin)}
                style={{
                  position: 'absolute',
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  transform: 'translate(-50%, -50%)',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  zIndex: isSelected ? 10 : 2,
                }}
                aria-label={pin.name}
              >
                {/* Ping ring for broken points */}
                {isBroken && !isClaimed && (
                  <span
                    style={{
                      position: 'absolute',
                      inset: '-6px',
                      borderRadius: '50%',
                      background: '#e06c75',
                      opacity: 0.4,
                      animation: 'pulse 1.8s infinite',
                    }}
                  />
                )}
                {/* Pin Circle */}
                <div
                  style={{
                    width: isSelected ? '22px' : '16px',
                    height: isSelected ? '22px' : '16px',
                    borderRadius: '50%',
                    background: pinColor,
                    border: isSelected ? '3px solid var(--ivory)' : '2px solid var(--basalt)',
                    boxShadow: '0 2px 8px rgba(0,0,0,.6)',
                    transition: 'all .2s ease',
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Selected Water Point Details Panel */}
        <div style={{ background: 'var(--basalt)', padding: '20px', borderRadius: '4px', border: '1px solid var(--clay)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          {selectedPoint ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '.75rem', color: 'var(--stone)', textTransform: 'uppercase', letterSpacing: '.05em' }}>
                  {selectedPoint.code}
                </span>
                <span
                  style={{
                    fontSize: '.75rem',
                    padding: '2px 8px',
                    borderRadius: '2px',
                    fontWeight: 600,
                    background:
                      selectedPoint.functionalState === 'FUNCTIONAL'
                        ? 'rgba(141,181,171,.2)'
                        : 'rgba(224,108,117,.2)',
                    color:
                      selectedPoint.functionalState === 'FUNCTIONAL'
                        ? 'var(--water)'
                        : '#e06c75',
                  }}
                >
                  {selectedPoint.functionalState}
                </span>
              </div>

              <h4 style={{ margin: '10px 0 6px', fontSize: '1.15rem' }}>{selectedPoint.name}</h4>
              <p className="muted" style={{ fontSize: '.85rem' }}>
                {selectedPoint.kebele}, {selectedPoint.woreda}, {selectedPoint.region}
              </p>

              <div style={{ margin: '18px 0', borderTop: '1px solid var(--clay)', paddingTop: '14px', fontSize: '.85rem', lineHeight: 1.8 }}>
                <div><span style={{ color: 'var(--stone)' }}>Hardware:</span> {selectedPoint.hardwareType}</div>
                <div><span style={{ color: 'var(--stone)' }}>Coordinates:</span> {selectedPoint.latitude.toFixed(4)}, {selectedPoint.longitude.toFixed(4)}</div>
                {selectedPoint.activeIncident && (
                  <div style={{ marginTop: '8px', padding: '8px 10px', background: 'var(--earth)', borderRadius: '2px' }}>
                    <div style={{ color: 'var(--ochre)', fontWeight: 600 }}>Active Ticket: {selectedPoint.activeIncident}</div>
                    <div style={{ color: 'var(--stone)', fontSize: '.8rem' }}>Stage: {selectedPoint.incidentStatus}</div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="muted" style={{ fontSize: '.9rem' }}>Select a pin on the map to inspect water point telemetry.</p>
          )}

          <div style={{ fontSize: '.75rem', color: 'var(--stone)', borderTop: '1px solid var(--clay)', paddingTop: '10px' }}>
            <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: 'var(--water)', marginRight: '6px' }} />
            Flowing & Verified &nbsp;
            <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#e06c75', marginRight: '6px' }} />
            Needs Repair
          </div>
        </div>
      </div>
    </div>
  );
}
