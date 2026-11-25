const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export interface DatasetProvenance {
  sourceName: string;
  sourceUrl: string;
  version: string;
  license: string;
  importDate: string;
  geographicCoverage: string;
  maintainer: string;
  knownLimitations: string[];
}

export interface GeoSearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  type: 'ADMINISTRATIVE' | 'FEATURE' | 'COORDINATE' | 'WATER_POINT';
  level?: string;
  coordinates: { lat: number; lng: number };
  bbox?: [number, number, number, number];
  datasetSource: string;
  distanceKm?: number;
}

export interface ReverseGeocodeResult {
  coordinates: { lat: number; lng: number };
  formattedAddress: string;
  hierarchy: {
    country: string;
    region?: string;
    zone?: string;
    woreda?: string;
    kebele?: string;
    locality?: string;
    exceptionNote?: string;
  };
  supportedLevels: string[];
  nearestLandmark?: {
    id: string;
    name: string;
    category: string;
    distanceMeters: number;
    coordinates: { lat: number; lng: number };
  };
  accuracyConfidence: 'VERIFIED_BOUNDARY' | 'INTERPOLATED_LOCALITY' | 'APPROXIMATE_COORDINATES';
  datasetSource: string;
  provenance: DatasetProvenance;
}

export interface CoverageAssessment {
  nationalCoveragePercent: number;
  adm1RegionCount: number;
  adm2ZoneCount: number;
  adm3WoredaCount: number;
  mappedKebelesWithBoundaries: number;
  totalMappedKebelesKnown: number;
  administrativeExceptionsRecognized: string[];
  featuresAvailableByCategory: Record<string, number>;
  sources: DatasetProvenance[];
  knownGaps: string[];
}

export interface AdministrativeDivision {
  id: string;
  code: string;
  name: string;
  localNameAmharic?: string;
  localNameOromo?: string;
  alternateNames: string[];
  level: string;
  parentId?: string;
  parentName?: string;
  centroid: { lat: number; lng: number };
  bbox: [number, number, number, number];
  isException?: boolean;
  exceptionNote?: string;
}

export interface GeographicFeature {
  id: string;
  name: string;
  localName?: string;
  category: string;
  coordinates: { lat: number; lng: number };
  region: string;
  zone?: string;
  woreda?: string;
  tags?: Record<string, string>;
  source: string;
}

export const geoService = {
  async search(query: string, userCoords?: { lat: number; lng: number }): Promise<GeoSearchResult[]> {
    if (!query || query.trim().length === 0) return [];
    try {
      let url = `${API_BASE_URL}/geo/search?q=${encodeURIComponent(query.trim())}`;
      if (userCoords) {
        url += `&lat=${userCoords.lat}&lng=${userCoords.lng}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('Search failed');
      const json = await res.json();
      return json.results || [];
    } catch (err) {
      console.warn('Geographic search error:', err);
      return [];
    }
  },

  async reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodeResult | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/geo/reverse?lat=${lat}&lng=${lng}`);
      if (!res.ok) throw new Error('Reverse geocode failed');
      const json = await res.json();
      return json.data;
    } catch (err) {
      console.warn('Reverse geocode error:', err);
      return null;
    }
  },

  async getCoverage(): Promise<CoverageAssessment | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/geo/coverage`);
      if (!res.ok) throw new Error('Coverage fetch failed');
      const json = await res.json();
      return json.data;
    } catch (err) {
      console.warn('Coverage fetch error:', err);
      return null;
    }
  },

  async getHierarchy(level?: string, parentId?: string): Promise<AdministrativeDivision[]> {
    try {
      let url = `${API_BASE_URL}/geo/hierarchy`;
      const params = new URLSearchParams();
      if (level) params.append('level', level);
      if (parentId) params.append('parentId', parentId);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error('Hierarchy fetch failed');
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('Hierarchy fetch error:', err);
      return [];
    }
  },

  async getFeatures(category?: string): Promise<GeographicFeature[]> {
    try {
      let url = `${API_BASE_URL}/geo/features`;
      if (category) url += `?category=${category}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Features fetch failed');
      const json = await res.json();
      return json.data || [];
    } catch (err) {
      console.warn('Features fetch error:', err);
      return [];
    }
  },
};
