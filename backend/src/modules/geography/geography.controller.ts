import { Request, Response } from 'express';
import {
  ETHIOPIA_ADMIN_DIVISIONS,
  ETHIOPIA_GEOGRAPHIC_FEATURES,
  NATIONAL_COVERAGE_REPORT,
  UN_OCHA_PROVENANCE,
} from './ethiopia-admin-data.js';
import type {
  GeoSearchResult,
  ReverseGeocodeResult,
  FeatureCategory,
} from './geography.types.js';

// Haversine distance formula in meters
function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Radius of the Earth in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Check if point falls within bounding box [minLng, minLat, maxLng, maxLat]
function isPointInBBox(lat: number, lng: number, bbox: [number, number, number, number]): boolean {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat;
}

export const searchGeography = async (req: Request, res: Response) => {
  const q = ((req.query.q as string) || '').trim();
  const category = (req.query.category as string) || '';
  const userLat = parseFloat(req.query.lat as string);
  const userLng = parseFloat(req.query.lng as string);
  const hasUserCoords = !isNaN(userLat) && !isNaN(userLng);

  if (!q) {
    return res.json({ results: [], count: 0 });
  }

  const results: GeoSearchResult[] = [];

  // 1. Check for Latitude/Longitude coordinate inputs (e.g. "8.9806, 37.8532" or "8.9806 N, 37.8532 E")
  const coordRegex = /^(-?\d+(\.\d+)?)\s*[, ]\s*(-?\d+(\.\d+)?)$/;
  const coordMatch = q.match(coordRegex);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[3]);

    // Check if coordinates lie approximately within Ethiopian sovereign territory [33 to 48 E, 3 to 15 N]
    const inEthiopia = lat >= 3.0 && lat <= 15.0 && lng >= 33.0 && lng <= 48.0;

    results.push({
      id: `coord-${lat}-${lng}`,
      title: `GPS Coordinates: ${lat.toFixed(4)}°, ${lng.toFixed(4)}°`,
      subtitle: inEthiopia ? 'Located within Ethiopian geographic territory' : 'Geographic coordinates (Outside Ethiopia)',
      category: 'COORDINATE',
      type: 'COORDINATE',
      coordinates: { lat, lng },
      datasetSource: 'Direct Coordinate Input',
      distanceKm: hasUserCoords ? Math.round(calculateDistanceMeters(userLat, userLng, lat, lng) / 1000) : undefined,
    });
  }

  const queryLower = q.toLowerCase();

  // 2. Search Administrative Divisions (Regions, Zones, Woredas, Kebeles)
  ETHIOPIA_ADMIN_DIVISIONS.forEach((div) => {
    const matchesName = div.name.toLowerCase().includes(queryLower);
    const matchesAmharic = div.localNameAmharic?.toLowerCase().includes(queryLower);
    const matchesOromo = div.localNameOromo?.toLowerCase().includes(queryLower);
    const matchesTigrinya = div.localNameTigrinya?.toLowerCase().includes(queryLower);
    const matchesSomali = div.localNameSomali?.toLowerCase().includes(queryLower);
    const matchesAlternate = div.alternateNames.some((alt) => alt.toLowerCase().includes(queryLower));

    if (matchesName || matchesAmharic || matchesOromo || matchesTigrinya || matchesSomali || matchesAlternate) {
      const localNamesDisplay = [div.localNameAmharic, div.localNameOromo].filter(Boolean).join(' • ');
      const subtitle = [div.level, div.parentName, localNamesDisplay].filter(Boolean).join(' | ');

      results.push({
        id: div.id,
        title: div.name,
        subtitle,
        category: div.level,
        type: 'ADMINISTRATIVE',
        level: div.level,
        coordinates: div.centroid,
        bbox: div.bbox,
        datasetSource: div.provenance.sourceName,
        distanceKm: hasUserCoords
          ? Math.round(calculateDistanceMeters(userLat, userLng, div.centroid.lat, div.centroid.lng) / 1000)
          : undefined,
      });
    }
  });

  // 3. Search Natural Landmarks, Water Bodies, Mountains & Public Facilities
  ETHIOPIA_GEOGRAPHIC_FEATURES.forEach((feat) => {
    if (category && feat.category !== category) return;

    const matchesName = feat.name.toLowerCase().includes(queryLower);
    const matchesLocal = feat.localName?.toLowerCase().includes(queryLower);
    const matchesAlt = feat.alternateNames?.some((a) => a.toLowerCase().includes(queryLower));

    if (matchesName || matchesLocal || matchesAlt) {
      const locationContext = [feat.woreda, feat.zone, feat.region].filter(Boolean).join(', ');
      results.push({
        id: feat.id,
        title: feat.name,
        subtitle: `${feat.category.replace('_', ' ')} • ${feat.localName || ''} (${locationContext})`,
        category: feat.category,
        type: 'FEATURE',
        coordinates: feat.coordinates,
        datasetSource: feat.source,
        distanceKm: hasUserCoords
          ? Math.round(calculateDistanceMeters(userLat, userLng, feat.coordinates.lat, feat.coordinates.lng) / 1000)
          : undefined,
      });
    }
  });

  // If user provided origin coordinates, sort results by geographical proximity
  if (hasUserCoords) {
    results.sort((a, b) => (a.distanceKm ?? 999999) - (b.distanceKm ?? 999999));
  }

  return res.json({
    query: q,
    results: results.slice(0, 15),
    count: results.length,
  });
};

export const reverseGeocode = async (req: Request, res: Response) => {
  const lat = parseFloat(req.query.lat as string);
  const lng = parseFloat(req.query.lng as string);

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ error: 'Valid latitude and longitude coordinates are required.' });
  }

  // 1. Identify Administrative Hierarchy using bounding boxes & closest centroids
  const candidateRegions = ETHIOPIA_ADMIN_DIVISIONS.filter(
    (d) => (d.level === 'REGION' || d.level === 'CHARTERED_CITY') && isPointInBBox(lat, lng, d.bbox)
  );

  const region = candidateRegions[0] || ETHIOPIA_ADMIN_DIVISIONS.find((d) => d.id === 'eth-adm1-oromia');

  const candidateZones = ETHIOPIA_ADMIN_DIVISIONS.filter(
    (d) => (d.level === 'ZONE' || d.level === 'SUB_CITY') && isPointInBBox(lat, lng, d.bbox)
  );
  const zone = candidateZones[0];

  const candidateWoredas = ETHIOPIA_ADMIN_DIVISIONS.filter(
    (d) => d.level === 'WOREDA' && isPointInBBox(lat, lng, d.bbox)
  );
  const woreda = candidateWoredas[0];

  const candidateKebeles = ETHIOPIA_ADMIN_DIVISIONS.filter(
    (d) => d.level === 'KEBELE' && isPointInBBox(lat, lng, d.bbox)
  );
  const kebele = candidateKebeles[0];

  // 2. Identify Nearest Geographic Landmark / Water Body / Facility
  let nearestLandmark: ReverseGeocodeResult['nearestLandmark'] | undefined = undefined;
  let minDistance = Infinity;

  ETHIOPIA_GEOGRAPHIC_FEATURES.forEach((feat) => {
    const dist = calculateDistanceMeters(lat, lng, feat.coordinates.lat, feat.coordinates.lng);
    if (dist < minDistance) {
      minDistance = dist;
      nearestLandmark = {
        id: feat.id,
        name: feat.name,
        category: feat.category,
        distanceMeters: dist,
        coordinates: feat.coordinates,
      };
    }
  });

  const supportedLevels: string[] = ['Country'];
  if (region) supportedLevels.push(region.level === 'CHARTERED_CITY' ? 'Chartered City' : 'Region');
  if (zone) supportedLevels.push(zone.level === 'SUB_CITY' ? 'Sub-City' : 'Zone');
  if (woreda) supportedLevels.push('Woreda');
  if (kebele) supportedLevels.push('Kebele');

  // Format respectful address string reflecting real administrative exceptions
  const addressParts: string[] = [];
  if (kebele) addressParts.push(kebele.name);
  if (woreda) addressParts.push(woreda.name);
  if (zone) addressParts.push(zone.name);
  if (region) addressParts.push(region.name);
  addressParts.push('Ethiopia');

  const activeLandmark = nearestLandmark as { id: string; name: string; category: FeatureCategory; distanceMeters: number; coordinates: { lat: number; lng: number } } | undefined;

  const result: ReverseGeocodeResult = {
    coordinates: { lat, lng },
    formattedAddress: addressParts.join(', '),
    hierarchy: {
      country: 'Ethiopia',
      region: region?.name,
      zone: zone?.name,
      woreda: woreda?.name,
      kebele: kebele?.name,
      locality: activeLandmark && activeLandmark.distanceMeters < 1500 ? activeLandmark.name : undefined,
      exceptionNote: region?.isException ? region.exceptionNote : zone?.isException ? zone.exceptionNote : undefined,
    },
    supportedLevels,
    nearestLandmark: activeLandmark && minDistance < 10000 ? activeLandmark : undefined,
    accuracyConfidence: kebele
      ? 'VERIFIED_BOUNDARY'
      : woreda
        ? 'INTERPOLATED_LOCALITY'
        : 'APPROXIMATE_COORDINATES',
    datasetSource: 'UN OCHA / HDX COD-AB & OpenStreetMap Verified Features',
    provenance: UN_OCHA_PROVENANCE,
  };

  return res.json({ data: result });
};

export const getCoverageAssessment = async (req: Request, res: Response) => {
  return res.json({ data: NATIONAL_COVERAGE_REPORT });
};

export const getAdministrativeHierarchy = async (req: Request, res: Response) => {
  const level = req.query.level as string;
  const parentId = req.query.parentId as string;

  let divisions = [...ETHIOPIA_ADMIN_DIVISIONS];
  if (level) {
    divisions = divisions.filter((d) => d.level === level);
  }
  if (parentId) {
    divisions = divisions.filter((d) => d.parentId === parentId);
  }

  return res.json({ data: divisions, count: divisions.length });
};

export const getGeographicFeatures = async (req: Request, res: Response) => {
  const category = req.query.category as FeatureCategory;
  let features = [...ETHIOPIA_GEOGRAPHIC_FEATURES];

  if (category) {
    features = features.filter((f) => f.category === category);
  }

  return res.json({ data: features, count: features.length });
};
