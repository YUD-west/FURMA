import type { Incident, WaterPoint } from '../types';
import { offlineQueue } from './offlineQueue';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

// Cache keys for offline-first support
const CACHE_KEY_WATER_POINTS = 'furma_cache_water_points';
const CACHE_KEY_INCIDENTS = 'furma_cache_incidents';
const TOKEN_KEY_PREFIX = 'furma_token_';
const ACTIVE_USER_KEY = 'furma_active_user';

// In-Memory Stale-While-Revalidate (SWR) cache for instantaneous tab switching
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();
const inFlightRequests = new Map<string, Promise<any>>();
const SWR_TTL_MS = 20000; // 20s fresh window

function deduplicateRequest<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing;
  }
  const promise = fn().finally(() => {
    inFlightRequests.delete(key);
  });
  inFlightRequests.set(key, promise);
  return promise;
}

function getFromMemoryCache<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp < SWR_TTL_MS) {
    return entry.data;
  }
  return null;
}

function setMemoryCache<T>(key: string, data: T): void {
  memoryCache.set(key, { data, timestamp: Date.now() });
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    memoryCache.clear();
  } else {
    for (const key of memoryCache.keys()) {
      if (key.startsWith(prefix)) {
        memoryCache.delete(key);
      }
    }
  }
}

export interface StoredSession {
  token: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    phone?: string;
    organizationId?: string;
  };
}

// Pre-registered official credentials for demo/development environments
const DEV_PORTAL_LOGINS: Record<string, { email: string; pass: string }> = {
  CITIZEN: { email: 'chala@ambo.et', pass: 'WaterPass2026!' },
  INSTITUTION: { email: 'waterboard@ambo.gov.et', pass: 'WaterPass2026!' },
  TECHNICIAN: { email: 'desta.tech@ambo.et', pass: 'WaterPass2026!' },
  VERIFIER: { email: 'meron.verifier@waterwitness.org', pass: 'WaterPass2026!' },
  FUNDER: { email: 'grants@oromia-waterfund.org', pass: 'WaterPass2026!' },
};

async function getAuthHeaders(role: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };

  // 1. Check local session storage for existing active token
  let token = localStorage.getItem(`${TOKEN_KEY_PREFIX}${role}`) || localStorage.getItem('furma_active_token');

  // 2. If token does not exist in demo/development mode, authenticate via official API endpoint
  if (!token && DEV_PORTAL_LOGINS[role]) {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DEV_PORTAL_LOGINS[role]),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.token) {
          const authToken = String(json.token);
          token = authToken;
          localStorage.setItem(`${TOKEN_KEY_PREFIX}${role}`, authToken);
          localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(json.user));
        }
      }
    } catch (e) {
      console.warn(`[API] Authentication endpoint unreachable for role ${role}`);
    }
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export const api = {
  // Authentication
  async login(email: string, password: string) {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Authentication failed' }));
      throw new Error(err.error || 'Invalid credentials');
    }
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('furma_active_token', data.token);
      localStorage.setItem(`${TOKEN_KEY_PREFIX}${data.user.role}`, data.token);
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(data.user));
    }
    return data;
  },

  async register(data: { email: string; password: string; fullName: string; role: string; phone?: string }) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Registration failed' }));
      throw new Error(err.error || 'Registration failed');
    }
    const result = await res.json();
    if (result.token) {
      localStorage.setItem('furma_active_token', result.token);
      localStorage.setItem(`${TOKEN_KEY_PREFIX}${result.user.role}`, result.token);
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(result.user));
    }
    return result;
  },

  async getMe(token: string) {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Session expired or unauthorized');
    return res.json();
  },

  logout() {
    localStorage.removeItem('furma_active_token');
    localStorage.removeItem(ACTIVE_USER_KEY);
    Object.keys(DEV_PORTAL_LOGINS).forEach((role) => {
      localStorage.removeItem(`${TOKEN_KEY_PREFIX}${role}`);
    });
  },

  // Water Points (Real Persistent API with Cache Layer)
  async getWaterPoints(forceRefresh = false): Promise<WaterPoint[]> {
    const cacheKey = 'water_points_list';
    if (!forceRefresh) {
      const memoryHit = getFromMemoryCache<WaterPoint[]>(cacheKey);
      if (memoryHit) return memoryHit;
    }

    return deduplicateRequest(cacheKey, async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/water-points`);
        if (!res.ok) {
          throw new Error(`Failed to load water points (HTTP ${res.status})`);
        }
        const json = await res.json();
        const points = json.data || [];
        setMemoryCache(cacheKey, points);
        // Cache successful response for offline viewing
        try {
          localStorage.setItem(CACHE_KEY_WATER_POINTS, JSON.stringify(points));
        } catch {}
        return points;
      } catch (err) {
        // If network fails, serve authentic cached data if available
        const cached = localStorage.getItem(CACHE_KEY_WATER_POINTS);
        if (cached) {
          try {
            return JSON.parse(cached);
          } catch {}
        }
        throw err;
      }
    });
  },

  // Incidents (Real Persistent API with Cache Layer)
  async getIncidents(forceRefresh = false): Promise<Incident[]> {
    const cacheKey = 'incidents_list';
    if (!forceRefresh) {
      const memoryHit = getFromMemoryCache<Incident[]>(cacheKey);
      if (memoryHit) return memoryHit;
    }

    return deduplicateRequest(cacheKey, async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/incidents`);
        if (!res.ok) {
          throw new Error(`Failed to load incidents (HTTP ${res.status})`);
        }
        const json = await res.json();
        const incidents = json.data || [];
        setMemoryCache(cacheKey, incidents);
        // Cache successful response for offline viewing
        try {
          localStorage.setItem(CACHE_KEY_INCIDENTS, JSON.stringify(incidents));
        } catch {}
        return incidents;
      } catch (err) {
        const cached = localStorage.getItem(CACHE_KEY_INCIDENTS);
        if (cached) {
          try {
            return JSON.parse(cached);
          } catch {}
        }
        throw err;
      }
    });
  },

  async reportIncident(data: {
    waterPointId: string;
    waterPointCode?: string;
    waterPointName?: string;
    description: string;
    breakageCategory: string;
    evidenceMediaUrls?: string[];
  }): Promise<any> {
    invalidateCache('incidents');
    // Offline resilience: if device is offline, enqueue action
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      offlineQueue.enqueue('REPORT_INCIDENT', data);
      return {
        offline: true,
        message: 'Saved offline: Network connectivity unavailable. Report queued for automatic synchronization.',
        data: {
          id: `offline-${Date.now()}`,
          ticketNumber: 'OFFLINE-QUEUED',
          ...data,
          status: 'REPORTED',
          createdAt: new Date().toISOString(),
        },
      };
    }

    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Incident report submission failed' }));
      throw new Error(err.error || 'Failed to report incident');
    }
    return res.json();
  },

  async corroborateIncident(incidentId: string, notes?: string): Promise<any> {
    invalidateCache('incidents');
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      offlineQueue.enqueue('CORROBORATE_INCIDENT', { incidentId, notes });
      return {
        offline: true,
        message: 'Saved offline: Corroboration queued for automatic synchronization.',
      };
    }

    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/corroborate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Corroboration failed' }));
      throw new Error(err.error || 'Failed to corroborate incident');
    }
    return res.json();
  },

  async disputeIncident(incidentId: string, notes?: string, coordinates?: { lat: number; lng: number }): Promise<any> {
    invalidateCache('incidents');
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      offlineQueue.enqueue('DISPUTE_INCIDENT', { incidentId, notes, coordinates });
      return {
        offline: true,
        message: 'Saved offline: Community dispute queued for automatic synchronization.',
      };
    }

    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/dispute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ notes, coordinates }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Dispute submission failed' }));
      throw new Error(err.error || 'Failed to submit dispute');
    }
    return res.json();
  },

  async acceptResponsibility(incidentId: string, institutionName?: string): Promise<any> {
    invalidateCache('incidents');
    const headers = await getAuthHeaders('INSTITUTION');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/accept`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ institutionName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Failed to accept responsibility' }));
      throw new Error(err.error || 'Failed to accept responsibility');
    }
    return res.json();
  },

  async assignTechnician(incidentId: string, technicianId: string, technicianName: string): Promise<any> {
    invalidateCache('incidents');
    const headers = await getAuthHeaders('INSTITUTION');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/assign`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ technicianId, technicianName }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Technician assignment failed' }));
      throw new Error(err.error || 'Failed to assign technician');
    }
    return res.json();
  },

  // Repairs (Step 5)
  async submitRepairClaim(data: {
    incidentId: string;
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls?: string[];
  }): Promise<any> {
    invalidateCache('incidents');
    const headers = await getAuthHeaders('TECHNICIAN');
    const res = await fetch(`${API_BASE_URL}/repairs`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Repair claim submission failed' }));
      throw new Error(err.error || 'Failed to submit repair claim');
    }
    return res.json();
  },

  // Verification (Step 6)
  async submitVerification(
    incidentId: string,
    verificationData: {
      isRestored: boolean;
      waterFlowVideoUrl: string;
      flowRateLitersPerMin?: number;
      verifierLatitude: number;
      verifierLongitude: number;
      notes?: string;
    }
  ): Promise<any> {
    invalidateCache('incidents');
    const headers = await getAuthHeaders('VERIFIER');
    const res = await fetch(`${API_BASE_URL}/verification/${incidentId}/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify(verificationData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Verification submission failed' }));
      throw new Error(err.error || 'Failed to submit verification');
    }
    return res.json();
  },

  // Funding & Escrow (Step 7)
  async listFundingPools(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/funding/pools`);
    if (!res.ok) {
      throw new Error(`Failed to load funding pools (HTTP ${res.status})`);
    }
    return res.json();
  },

  async releaseEscrow(escrowId: string): Promise<any> {
    invalidateCache('incidents');
    const headers = await getAuthHeaders('FUNDER');
    const res = await fetch(`${API_BASE_URL}/funding/escrow/${escrowId}/release`, {
      method: 'POST',
      headers,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Escrow release failed' }));
      throw new Error(err.error || 'Failed to release escrow funds');
    }
    return res.json();
  },
};

// Wire the offline queue sync handler cleanly without circular module imports
offlineQueue.registerSyncHandler(async (action) => {
  if (action.type === 'REPORT_INCIDENT') {
    return api.reportIncident(action.payload);
  } else if (action.type === 'CORROBORATE_INCIDENT') {
    return api.corroborateIncident(action.payload.incidentId, action.payload.notes);
  } else if (action.type === 'DISPUTE_INCIDENT') {
    return api.disputeIncident(action.payload.incidentId, action.payload.notes, action.payload.coordinates);
  }
});
