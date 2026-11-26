import { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from '../../i18n';
import { useTheme } from '../../theme';
import {
  geoService,
  type GeoSearchResult,
  type ReverseGeocodeResult,
  type GeographicFeature,
  type AdministrativeDivision,
  type CoverageAssessment,
} from '../../services/geoService';
import type { WaterPoint } from '../../types';

interface EthiopiaMapProps {
  initialWaterPoints?: WaterPoint[];
  onSelectLocation?: (loc: {
    lat: number;
    lng: number;
    formattedAddress: string;
    hierarchy: ReverseGeocodeResult['hierarchy'];
  }) => void;
  height?: string;
}

const DEFAULT_ETHIOPIA_CENTER: [number, number] = [9.0222, 38.7468]; // Addis Ababa centroid
const AMBO_WATER_POINT: [number, number] = [8.9806, 37.8532]; // Primary active test site

export function EthiopiaInteractiveMap({
  initialWaterPoints = [],
  onSelectLocation,
  height = '620px',
}: EthiopiaMapProps) {
  const { t, isRtl } = useTranslation();
  const { resolvedTheme } = useTheme();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const adminLayerRef = useRef<L.LayerGroup | null>(null);
  const featuresLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  // Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Layer Toggles
  const [showWaterPoints, setShowWaterPoints] = useState(true);
  const [showAdminBoundaries, setShowAdminBoundaries] = useState(true);
  const [showHydrology, setShowHydrology] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [tileMode, setTileMode] = useState<'DARK' | 'STREET'>(() => (resolvedTheme === 'light' ? 'STREET' : 'DARK'));

  // Sync default tileMode with active resolved theme
  useEffect(() => {
    setTileMode(resolvedTheme === 'light' ? 'STREET' : 'DARK');
  }, [resolvedTheme]);

  // Location Picker State
  const [isPickerMode, setIsPickerMode] = useState(false);
  const [pickedLocation, setPickedLocation] = useState<ReverseGeocodeResult | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Proximity Filter
  const [proximityRadiusKm, setProximityRadiusKm] = useState<number | null>(null);

  // Provenance / Coverage Modal
  const [showCoverageModal, setShowCoverageModal] = useState(false);
  const [coverageData, setCoverageData] = useState<CoverageAssessment | null>(null);

  // Data cache
  const [adminDivisions, setAdminDivisions] = useState<AdministrativeDivision[]>([]);
  const [geoFeatures, setGeoFeatures] = useState<GeographicFeature[]>([]);

  // 1. Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: AMBO_WATER_POINT,
      zoom: 12,
      minZoom: 5,
      maxZoom: 18,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    // Dark Matter CartoDB Basemap
    const darkTiles = L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }
    );

    darkTiles.addTo(map);

    // Initialize Layer Groups
    markersLayerRef.current = L.layerGroup().addTo(map);
    adminLayerRef.current = L.layerGroup().addTo(map);
    featuresLayerRef.current = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;

    // Load static datasets
    geoService.getHierarchy().then((data) => setAdminDivisions(data));
    geoService.getFeatures().then((data) => setGeoFeatures(data));
    geoService.getCoverage().then((data) => setCoverageData(data));

    // Handle map click in picker mode
    map.on('click', (e: L.LeafletMouseEvent) => {
      handleDropPin(e.latlng.lat, e.latlng.lng);
    });

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // 2. Handle Basemap Tile Switch
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.eachLayer((layer) => {
      if (layer instanceof L.TileLayer) {
        mapInstanceRef.current?.removeLayer(layer);
      }
    });

    const tileUrl =
      tileMode === 'DARK'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png';

    const tiles = L.tileLayer(tileUrl, {
      attribution:
        tileMode === 'DARK'
          ? '&copy; CARTO &copy; OpenStreetMap'
          : '&copy; OpenStreetMap Humanitarian Team',
      maxZoom: 19,
    });

    tiles.addTo(mapInstanceRef.current);
  }, [tileMode]);

  // 3. Render Administrative Boundaries
  useEffect(() => {
    if (!adminLayerRef.current) return;
    adminLayerRef.current.clearLayers();

    if (!showAdminBoundaries) return;

    adminDivisions.forEach((div) => {
      if (div.level === 'REGION' || div.level === 'ZONE' || div.level === 'WOREDA') {
        const [minLng, minLat, maxLng, maxLat] = div.bbox;
        const bounds: L.LatLngBoundsExpression = [
          [minLat, minLng],
          [maxLat, maxLng],
        ];

        const isWoreda = div.level === 'WOREDA';
        const rect = L.rectangle(bounds, {
          color: isWoreda ? '#5dade2' : '#c0924f',
          weight: isWoreda ? 1.5 : 2,
          dashArray: isWoreda ? '4, 4' : undefined,
          fillColor: isWoreda ? '#5dade2' : '#c0924f',
          fillOpacity: 0.04,
        });

        rect.bindPopup(`
          <div style="font-family: inherit; color: var(--ivory); padding: 4px;">
            <strong style="color: var(--ivory); font-size: 1rem;">${div.name} (${div.level})</strong>
            <p style="margin: 4px 0; font-size: .85rem; color: var(--stone);">${div.localNameAmharic || ''} ${div.localNameOromo ? '• ' + div.localNameOromo : ''}</p>
            <div style="font-size: .75rem; color: var(--stone); border-top: 1px solid var(--clay); padding-top: 4px; margin-top: 6px;">
              ${t.map.sourceLabel}: ${div.code} • UN OCHA COD-AB
            </div>
          </div>
        `);

        rect.addTo(adminLayerRef.current!);
      }
    });
  }, [adminDivisions, showAdminBoundaries, t]);

  // 4. Render Geographic Features (Hydrology, Mountains, Health Facilities)
  useEffect(() => {
    if (!featuresLayerRef.current) return;
    featuresLayerRef.current.clearLayers();

    geoFeatures.forEach((feat) => {
      const isWater = feat.category === 'RIVER' || feat.category === 'LAKE';
      const isFac = feat.category === 'HEALTH_FACILITY' || feat.category === 'MARKET';

      if (isWater && !showHydrology) return;
      if (isFac && !showFacilities) return;

      const color = isWater ? '#5dade2' : feat.category === 'HEALTH_FACILITY' ? '#e74c3c' : '#f39c12';
      const iconChar = isWater ? '🌊' : feat.category === 'HEALTH_FACILITY' ? '🏥' : '🏛️';

      const customIcon = L.divIcon({
        className: 'custom-feature-icon',
        html: `<div style="background: rgba(35,31,24,0.85); border: 1.5px solid ${color}; border-radius: 50%; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center; font-size: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.5);">${iconChar}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });

      const marker = L.marker([feat.coordinates.lat, feat.coordinates.lng], { icon: customIcon });
      marker.bindPopup(`
        <div style="font-family: inherit; color: var(--ivory); padding: 4px;">
          <strong style="color: var(--ivory); font-size: .95rem;">${feat.name}</strong>
          <div style="font-size: .8rem; color: var(--stone); margin: 2px 0;">${feat.category.replace('_', ' ')} • ${feat.localName || ''}</div>
          <div style="font-size: .75rem; color: var(--stone); margin-top: 4px;">${t.map.sourceLabel}: ${feat.source}</div>
        </div>
      `);

      marker.addTo(featuresLayerRef.current!);
    });
  }, [geoFeatures, showHydrology, showFacilities, t]);

  // 5. Render FURMA Water Points with Status Badges
  useEffect(() => {
    if (!markersLayerRef.current) return;
    markersLayerRef.current.clearLayers();

    if (!showWaterPoints) return;

    // Combine static initialWaterPoints with default test network
    const points: WaterPoint[] =
      initialWaterPoints.length > 0
        ? initialWaterPoints
        : [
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
            },
          ];

    points.forEach((wp) => {
      // Proximity check if user selected a filter
      if (proximityRadiusKm && pickedLocation) {
        const distKm =
          L.latLng(pickedLocation.coordinates.lat, pickedLocation.coordinates.lng).distanceTo(
            L.latLng(wp.latitude, wp.longitude)
          ) / 1000;
        if (distKm > proximityRadiusKm) return;
      }

      const isBroken = wp.functionalState !== 'FUNCTIONAL';
      const markerColor = isBroken ? '#c0924f' : '#5dade2';
      const iconPulse = isBroken ? 'pulse-broken' : 'pulse-ok';

      const customIcon = L.divIcon({
        className: 'furma-water-marker',
        html: `
          <div style="position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center;">
            <div class="${iconPulse}" style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background: ${markerColor}; opacity: 0.25;"></div>
            <div style="width: 22px; height: 22px; border-radius: 50%; background: var(--basalt); border: 2.5px solid ${markerColor}; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 8px rgba(0,0,0,0.4); z-index: 2;">
              <span style="font-size: 11px;">💧</span>
            </div>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const marker = L.marker([wp.latitude, wp.longitude], { icon: customIcon });

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${wp.latitude},${wp.longitude}`;

      marker.bindPopup(`
        <div style="font-family: inherit; color: var(--ivory); padding: 6px; min-width: 220px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span style="font-size: .75rem; color: var(--stone); font-weight: 600;">${wp.code}</span>
            <span style="font-size: .72rem; padding: 2px 6px; border-radius: 2px; font-weight: 600; background: ${isBroken ? 'var(--badge-ochre-bg)' : 'var(--badge-water-bg)'}; color: ${isBroken ? 'var(--ochre)' : 'var(--water)'};">
              ${isBroken ? t.map.repairNeeded : t.map.operational}
            </span>
          </div>
          <h4 style="margin: 4px 0 6px; font-size: .95rem; color: var(--ivory);">${wp.name}</h4>
          <div style="font-size: .82rem; color: var(--stone); line-height: 1.4;">
            ${wp.hardwareType}<br />
            <strong>${t.common.location}:</strong> ${wp.kebele}, ${wp.woreda}, ${wp.region}
          </div>
          <div style="margin-top: 10px; display: flex; gap: 8px;">
            <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 5px 10px; font-size: .75rem; background: var(--ivory); color: var(--basalt); text-decoration: none; border-radius: 2px; font-weight: 500;">
              ${t.map.directions}
            </a>
          </div>
        </div>
      `);

      marker.addTo(markersLayerRef.current!);
    });
  }, [initialWaterPoints, showWaterPoints, proximityRadiusKm, pickedLocation, t]);

  // 6. Handle Search Submission / Keystroke
  const handleSearchChange = async (text: string) => {
    setSearchQuery(text);
    if (text.trim().length >= 2) {
      setIsSearching(true);
      setShowSuggestions(true);
      const results = await geoService.search(text);
      setSearchResults(results);
      setIsSearching(false);
    } else {
      setSearchResults([]);
      setShowSuggestions(false);
    }
  };

  const handleSelectSearchResult = (result: GeoSearchResult) => {
    setSearchQuery(result.title);
    setShowSuggestions(false);

    if (mapInstanceRef.current) {
      if (result.bbox) {
        const [minLng, minLat, maxLng, maxLat] = result.bbox;
        mapInstanceRef.current.fitBounds([
          [minLat, minLng],
          [maxLat, maxLng],
        ]);
      } else {
        mapInstanceRef.current.flyTo([result.coordinates.lat, result.coordinates.lng], 15, {
          duration: 1.2,
        });
      }

      // If user searched a place, drop a pin there
      handleDropPin(result.coordinates.lat, result.coordinates.lng);
    }
  };

  // 7. Handle Pin Dropping & Reverse Geocoding
  const handleDropPin = async (lat: number, lng: number) => {
    if (!mapInstanceRef.current) return;

    setIsGeocoding(true);

    // Remove prior picker marker if exists
    if (pickerMarkerRef.current) {
      mapInstanceRef.current.removeLayer(pickerMarkerRef.current);
    }

    const pinIcon = L.divIcon({
      className: 'picker-pin-icon',
      html: `
        <div style="position: relative; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;">
          <div style="width: 28px; height: 28px; border-radius: 50% 50% 50% 0; background: #5dade2; transform: rotate(-45deg); border: 2px solid #ffffff; box-shadow: 0 4px 10px rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center;">
            <div style="width: 8px; height: 8px; border-radius: 50%; background: var(--basalt);"></div>
          </div>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 36],
    });

    const marker = L.marker([lat, lng], { icon: pinIcon, draggable: true }).addTo(
      mapInstanceRef.current
    );

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      handleDropPin(pos.lat, pos.lng);
    });

    pickerMarkerRef.current = marker;

    const geocoded = await geoService.reverseGeocode(lat, lng);
    setPickedLocation(geocoded);
    setIsGeocoding(false);

    if (geocoded && onSelectLocation) {
      onSelectLocation({
        lat,
        lng,
        formattedAddress: geocoded.formattedAddress,
        hierarchy: geocoded.hierarchy,
      });
    }
  };

  const handleUseCurrentGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo([latitude, longitude], 15);
        }
        handleDropPin(latitude, longitude);
      },
      () => {
        // Fallback to Ambo ground reference
        if (mapInstanceRef.current) {
          mapInstanceRef.current.flyTo(AMBO_WATER_POINT, 14);
        }
        handleDropPin(AMBO_WATER_POINT[0], AMBO_WATER_POINT[1]);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  return (
    <div style={{ background: 'var(--earth)', border: '1px solid var(--clay)', borderRadius: '4px', padding: 'clamp(14px, 3.5vw, 22px)', marginTop: '24px' }}>
      {/* Top Header: Title & Dataset Coverage Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <div>
          <h3 style={{ fontSize: 'clamp(1.15rem, 4vw, 1.35rem)', margin: 0, color: 'var(--ivory)' }}>
            {t.map.title}
          </h3>
          <p className="muted" style={{ fontSize: '.86rem', margin: '4px 0 0' }}>
            {t.map.subtitle}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            className="btn"
            style={{ fontSize: '.8rem', minHeight: '40px', padding: '6px 14px', borderColor: 'var(--clay)', color: 'var(--water)' }}
            onClick={() => setShowCoverageModal(true)}
          >
            📋 {t.map.coverageAssessmentButton}
          </button>
        </div>
      </div>

      {/* Unified Search Experience & Coordinate Bar */}
      <div style={{ position: 'relative', marginBottom: '16px', zIndex: 1001 }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ flex: '1 1 220px', minWidth: '200px', position: 'relative' }}>
            <input
              type="text"
              placeholder={t.map.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => searchResults.length > 0 && setShowSuggestions(true)}
              style={{
                width: '100%',
                minHeight: '46px',
                padding: '11px 16px',
                background: 'var(--basalt)',
                border: '1px solid var(--clay)',
                color: 'var(--ivory)',
                borderRadius: '2px',
                fontSize: '16px',
                boxSizing: 'border-box',
              }}
            />
            {isSearching && (
              <span style={{ position: 'absolute', [isRtl ? 'left' : 'right']: '14px', top: '14px', fontSize: '.8rem', color: 'var(--stone)' }}>
                {t.map.searching}
              </span>
            )}

            {/* Suggestions Dropdown */}
            {showSuggestions && searchResults.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '4px',
                  background: 'var(--basalt)',
                  border: '1px solid var(--clay)',
                  borderRadius: '2px',
                  maxHeight: '280px',
                  overflowY: 'auto',
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                  zIndex: 2000,
                }}
              >
                {searchResults.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleSelectSearchResult(item)}
                    style={{
                      padding: '12px 14px',
                      borderBottom: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.05)')}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
                  >
                    <div>
                      <div style={{ fontSize: '.9rem', color: 'var(--ivory)', fontWeight: 500 }}>
                        {item.title}
                      </div>
                      <div style={{ fontSize: '.78rem', color: 'var(--stone)', marginTop: '2px' }}>
                        {item.subtitle}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '.72rem',
                        padding: '3px 8px',
                        borderRadius: '2px',
                        background: 'rgba(93,173,226,0.15)',
                        color: 'var(--water)',
                        fontWeight: 600,
                      }}
                    >
                      {item.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn"
            style={{
              flex: '1 1 130px',
              minHeight: '46px',
              padding: '10px 14px',
              fontSize: '.85rem',
              borderColor: isPickerMode ? 'var(--water)' : 'var(--clay)',
              color: isPickerMode ? 'var(--water)' : 'var(--ivory)',
            }}
            onClick={() => setIsPickerMode(!isPickerMode)}
          >
            {isPickerMode ? t.map.pickerModeOn : t.map.pickerModeOff}
          </button>

          <button
            type="button"
            className="btn"
            style={{
              flex: '1 1 130px',
              minHeight: '46px',
              padding: '10px 14px',
              fontSize: '.85rem',
            }}
            onClick={handleUseCurrentGps}
          >
            🎯 {t.map.autoGps}
          </button>
        </div>
      </div>

      {/* Layer Toggle Bar */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          flexWrap: 'wrap',
          padding: '10px 14px',
          background: 'var(--basalt)',
          border: '1px solid var(--clay)',
          borderRadius: '2px',
          marginBottom: '14px',
          fontSize: '.82rem',
        }}
      >
        <span style={{ color: 'var(--stone)', fontWeight: 600 }}>{t.map.layersTitle}:</span>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--ivory)', cursor: 'pointer', minHeight: '36px' }}>
          <input
            type="checkbox"
            checked={showWaterPoints}
            onChange={(e) => setShowWaterPoints(e.target.checked)}
            style={{ width: '18px', height: '18px' }}
          />
          💧 {t.map.layerWaterPoints}
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--ivory)', cursor: 'pointer', minHeight: '36px' }}>
          <input
            type="checkbox"
            checked={showAdminBoundaries}
            onChange={(e) => setShowAdminBoundaries(e.target.checked)}
            style={{ width: '18px', height: '18px' }}
          />
          🗺️ {t.map.layerBoundaries}
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--ivory)', cursor: 'pointer', minHeight: '36px' }}>
          <input
            type="checkbox"
            checked={showHydrology}
            onChange={(e) => setShowHydrology(e.target.checked)}
            style={{ width: '18px', height: '18px' }}
          />
          🌊 {t.map.layerHydrology}
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--ivory)', cursor: 'pointer', minHeight: '36px' }}>
          <input
            type="checkbox"
            checked={showFacilities}
            onChange={(e) => setShowFacilities(e.target.checked)}
            style={{ width: '18px', height: '18px' }}
          />
          🏥 {t.map.layerFacilities}
        </label>

        {/* Proximity Filter */}
        <div style={{ display: 'flex', gap: '6px', alignItems: 'center', [isRtl ? 'marginRight' : 'marginLeft']: '8px', flexWrap: 'wrap' }}>
          <span style={{ color: 'var(--stone)' }}>{t.map.proximity}:</span>
          {[null, 5, 15, 50].map((dist) => (
            <button
              key={dist ?? 'all'}
              type="button"
              className="btn"
              style={{
                minHeight: '34px',
                padding: '4px 10px',
                fontSize: '.75rem',
                background: proximityRadiusKm === dist ? 'var(--water)' : 'transparent',
                color: proximityRadiusKm === dist ? 'var(--basalt)' : 'var(--ivory)',
                borderColor: proximityRadiusKm === dist ? 'var(--water)' : 'var(--clay)',
              }}
              onClick={() => setProximityRadiusKm(dist)}
            >
              {dist ? `${dist}km` : t.map.proximityAll}
            </button>
          ))}
        </div>

        <div style={{ [isRtl ? 'marginRight' : 'marginLeft']: 'auto', display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn"
            style={{ minHeight: '34px', padding: '4px 10px', fontSize: '.75rem', borderColor: 'var(--clay)' }}
            onClick={() => mapInstanceRef.current?.flyTo(DEFAULT_ETHIOPIA_CENTER, 6)}
          >
            🇪🇹 {t.map.nationalView}
          </button>
          <span style={{ color: 'var(--stone)' }}>{t.map.basemap}:</span>
          <button
            type="button"
            className="btn"
            style={{ minHeight: '34px', padding: '4px 10px', fontSize: '.75rem', background: tileMode === 'DARK' ? 'var(--ivory)' : 'transparent', color: tileMode === 'DARK' ? 'var(--basalt)' : 'var(--ivory)' }}
            onClick={() => setTileMode('DARK')}
          >
            {t.map.tileDark}
          </button>
          <button
            type="button"
            className="btn"
            style={{ minHeight: '34px', padding: '4px 10px', fontSize: '.75rem', background: tileMode === 'STREET' ? 'var(--ivory)' : 'transparent', color: tileMode === 'STREET' ? 'var(--basalt)' : 'var(--ivory)' }}
            onClick={() => setTileMode('STREET')}
          >
            {t.map.tileStreet}
          </button>
        </div>
      </div>

      {/* Main Interactive Map Canvas */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height,
          minHeight: '340px',
          borderRadius: '2px',
          border: '1px solid var(--clay)',
          background: 'var(--map-bg)',
          position: 'relative',
        }}
      />

      {/* Reverse Geocoding & Selected Location Card */}
      {pickedLocation && (
        <div
          style={{
            marginTop: '16px',
            padding: 'clamp(14px, 3.5vw, 20px)',
            background: 'var(--basalt)',
            border: '1px solid var(--clay)',
            borderLeft: isRtl ? '1px solid var(--clay)' : '4px solid var(--water)',
            borderRight: isRtl ? '4px solid var(--water)' : '1px solid var(--clay)',
            borderRadius: '2px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '.78rem', color: 'var(--water)', fontWeight: 600, textTransform: 'uppercase' }}>
                {isGeocoding ? t.map.resolvingHierarchy : `${t.map.reverseGeocodedLocation} (${pickedLocation.accuracyConfidence.replace('_', ' ')})`}
              </div>
              <h4 style={{ margin: '4px 0 8px', fontSize: '1.05rem', color: 'var(--ivory)' }}>
                {pickedLocation.formattedAddress}
              </h4>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '.84rem', color: 'var(--stone)' }}>
                <span><strong>{t.map.regionLabel}:</strong> {pickedLocation.hierarchy.region || t.common.notAvailable}</span>
                <span><strong>{t.map.zoneLabel}:</strong> {pickedLocation.hierarchy.zone || t.map.directWoreda}</span>
                <span><strong>{t.map.woredaLabel}:</strong> {pickedLocation.hierarchy.woreda || t.common.notAvailable}</span>
                <span><strong>{t.map.kebeleLabel}:</strong> {pickedLocation.hierarchy.kebele || t.map.boundaryPending}</span>
                {pickedLocation.nearestLandmark && (
                  <span style={{ color: 'var(--ivory)' }}>
                    📍 <strong>{t.map.nearbyLabel}:</strong> {pickedLocation.nearestLandmark.name} ({pickedLocation.nearestLandmark.distanceMeters}m)
                  </span>
                )}
              </div>

              {pickedLocation.hierarchy.exceptionNote && (
                <div style={{ fontSize: '.78rem', color: 'var(--ochre)', marginTop: '6px' }}>
                  ℹ️ {t.map.adminExceptionNote}: {pickedLocation.hierarchy.exceptionNote}
                </div>
              )}
            </div>

            <div style={{ textAlign: isRtl ? 'left' : 'right', minWidth: '160px' }}>
              <div className="ltr-val" style={{ fontSize: '.85rem', fontFamily: 'monospace', color: 'var(--ivory)' }}>
                {pickedLocation.coordinates.lat.toFixed(5)}° N, {pickedLocation.coordinates.lng.toFixed(5)}° E
              </div>
              <div style={{ fontSize: '.75rem', color: 'var(--stone)', marginTop: '2px' }}>
                {t.map.sourceLabel}: {pickedLocation.datasetSource}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dataset Provenance & Coverage Modal */}
      {showCoverageModal && coverageData && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--modal-overlay)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'clamp(12px, 3vw, 20px)',
            zIndex: 9999,
          }}
          onClick={() => setShowCoverageModal(false)}
        >
          <div
            style={{
              background: 'var(--earth)',
              border: '1px solid var(--clay)',
              borderRadius: '4px',
              maxWidth: '680px',
              width: '100%',
              padding: 'clamp(16px, 4vw, 28px)',
              maxHeight: '90vh',
              overflowY: 'auto',
              color: 'var(--ivory)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{t.map.coverageAssessmentTitle}</h3>
              <button
                type="button"
                className="btn"
                style={{ padding: '4px 10px', fontSize: '.85rem' }}
                onClick={() => setShowCoverageModal(false)}
              >
                ✕ {t.common.close}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              <div style={{ background: 'var(--basalt)', padding: '12px', borderRadius: '2px', textAlign: 'center' }}>
                <div className="ltr-val" style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--water)' }}>{coverageData.adm1RegionCount}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--stone)' }}>{t.map.regionsAndCities}</div>
              </div>
              <div style={{ background: 'var(--basalt)', padding: '12px', borderRadius: '2px', textAlign: 'center' }}>
                <div className="ltr-val" style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--water)' }}>{coverageData.adm2ZoneCount}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--stone)' }}>{t.map.zonesSubCities}</div>
              </div>
              <div style={{ background: 'var(--basalt)', padding: '12px', borderRadius: '2px', textAlign: 'center' }}>
                <div className="ltr-val" style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--water)' }}>{coverageData.adm3WoredaCount}</div>
                <div style={{ fontSize: '.75rem', color: 'var(--stone)' }}>{t.map.woredasMapped}</div>
              </div>
              <div style={{ background: 'var(--basalt)', padding: '12px', borderRadius: '2px', textAlign: 'center' }}>
                <div className="ltr-val" style={{ fontSize: '1.4rem', fontWeight: 600, color: 'var(--water)' }}>{coverageData.nationalCoveragePercent}%</div>
                <div style={{ fontSize: '.75rem', color: 'var(--stone)' }}>{t.map.nationalReach}</div>
              </div>
            </div>

            <h4 style={{ fontSize: '.95rem', color: 'var(--ochre)', marginBottom: '8px' }}>{t.map.integratedSources}</h4>
            {coverageData.sources.map((src, i) => (
              <div key={i} style={{ background: 'var(--basalt)', padding: '14px', borderRadius: '2px', marginBottom: '12px', fontSize: '.85rem' }}>
                <strong style={{ color: 'var(--ivory)' }}>{src.sourceName}</strong>
                <div style={{ fontSize: '.78rem', color: 'var(--stone)', margin: '4px 0' }}>
                  {t.map.licenseLabel}: {src.license} • {t.map.versionLabel}: {src.version} • {t.map.importLabel}: {new Date(src.importDate).toLocaleDateString()}
                </div>
                <div style={{ color: 'var(--stone)', fontSize: '.8rem' }}>{t.map.coverageLabel}: {src.geographicCoverage}</div>
              </div>
            ))}

            <h4 style={{ fontSize: '.95rem', color: 'var(--ochre)', margin: '16px 0 8px' }}>{t.map.recognizedExceptions}</h4>
            <ul style={{ paddingLeft: isRtl ? 0 : '20px', paddingRight: isRtl ? '20px' : 0, fontSize: '.84rem', color: 'var(--stone)', lineHeight: 1.6 }}>
              {coverageData.administrativeExceptionsRecognized.map((exc, i) => (
                <li key={i}>{exc}</li>
              ))}
            </ul>

            <h4 style={{ fontSize: '.95rem', color: 'var(--ochre)', margin: '16px 0 8px' }}>{t.map.knownLimitations}</h4>
            <ul style={{ paddingLeft: isRtl ? 0 : '20px', paddingRight: isRtl ? '20px' : 0, fontSize: '.84rem', color: 'var(--stone)', lineHeight: 1.6 }}>
              {coverageData.knownGaps.map((gap, i) => (
                <li key={i}>{gap}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
