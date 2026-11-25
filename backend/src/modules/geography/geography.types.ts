export type AdministrativeLevel =
  | 'COUNTRY'
  | 'REGION'
  | 'CHARTERED_CITY'
  | 'ZONE'
  | 'SPECIAL_ZONE'
  | 'SUB_CITY'
  | 'WOREDA'
  | 'SPECIAL_WOREDA'
  | 'KEBELE'
  | 'LOCALITY'
  | 'SETTLEMENT';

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

export interface AdministrativeDivision {
  id: string;
  code: string;
  name: string;
  localNameAmharic?: string;
  localNameOromo?: string;
  localNameTigrinya?: string;
  localNameSomali?: string;
  alternateNames: string[];
  level: AdministrativeLevel;
  parentId?: string;
  parentName?: string;
  centroid: { lat: number; lng: number };
  bbox: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  isException?: boolean;
  exceptionNote?: string;
  provenance: DatasetProvenance;
}

export type FeatureCategory =
  | 'WATER_BODY'
  | 'RIVER'
  | 'LAKE'
  | 'MOUNTAIN'
  | 'HEALTH_FACILITY'
  | 'SCHOOL'
  | 'MARKET'
  | 'SETTLEMENT'
  | 'WATER_POINT';

export interface GeographicFeature {
  id: string;
  name: string;
  localName?: string;
  alternateNames?: string[];
  category: FeatureCategory;
  coordinates: { lat: number; lng: number };
  region: string;
  zone?: string;
  woreda?: string;
  kebele?: string;
  tags?: Record<string, string>;
  source: string;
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
    category: FeatureCategory;
    distanceMeters: number;
    coordinates: { lat: number; lng: number };
  };
  accuracyConfidence: 'VERIFIED_BOUNDARY' | 'INTERPOLATED_LOCALITY' | 'APPROXIMATE_COORDINATES';
  datasetSource: string;
  provenance: DatasetProvenance;
}

export interface GeoSearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  type: 'ADMINISTRATIVE' | 'FEATURE' | 'COORDINATE' | 'WATER_POINT';
  level?: AdministrativeLevel;
  coordinates: { lat: number; lng: number };
  bbox?: [number, number, number, number];
  localNames?: Record<string, string>;
  datasetSource: string;
  distanceKm?: number;
}

export interface CoverageAssessment {
  nationalCoveragePercent: number;
  adm1RegionCount: number;
  adm2ZoneCount: number;
  adm3WoredaCount: number;
  mappedKebelesWithBoundaries: number;
  totalMappedKebelesKnown: number;
  administrativeExceptionsRecognized: string[];
  featuresAvailableByCategory: Record<FeatureCategory, number>;
  sources: DatasetProvenance[];
  knownGaps: string[];
}
