import type { Incident, WaterPoint } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

const ROLE_CREDENTIALS: Record<string, { email: string; pass: string }> = {
  CITIZEN: { email: 'chala@ambo.et', pass: 'WaterPass2026!' },
  INSTITUTION: { email: 'waterboard@ambo.gov.et', pass: 'WaterPass2026!' },
  TECHNICIAN: { email: 'desta.tech@ambo.et', pass: 'WaterPass2026!' },
  VERIFIER: { email: 'meron.verifier@waterwitness.org', pass: 'WaterPass2026!' },
  FUNDER: { email: 'grants@oromia-waterfund.org', pass: 'WaterPass2026!' },
};

const tokenCache: Record<string, string> = {};

async function getTokenForRole(role: string): Promise<string> {
  if (tokenCache[role]) return tokenCache[role];
  const creds = ROLE_CREDENTIALS[role] || ROLE_CREDENTIALS['CITIZEN'];
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: creds.email, password: creds.pass }),
    });
    const json = await res.json();
    if (json.token) {
      tokenCache[role] = json.token;
      return json.token;
    }
  } catch (err) {
    console.warn('Failed to auto-authenticate role:', role, err);
  }
  return '';
}

async function getAuthHeaders(role: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await getTokenForRole(role);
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
    return res.json();
  },

  async register(data: { email: string; password: string; fullName: string; role: string }) {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async getMe(token: string) {
    const res = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  },

  // Water Points
  async getWaterPoints(): Promise<WaterPoint[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/water-points`);
      if (!res.ok) throw new Error('API error');
      const json = await res.json();
      return json.data || [];
    } catch {
      return [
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
      ];
    }
  },

  // Incidents
  async getIncidents(): Promise<Incident[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/incidents`);
      if (!res.ok) throw new Error('API error');
      const json = await res.json();
      return json.data || [];
    } catch {
      return [];
    }
  },

  async reportIncident(data: {
    waterPointId: string;
    waterPointCode?: string;
    waterPointName?: string;
    description: string;
    breakageCategory: string;
    evidenceMediaUrls?: string[];
  }): Promise<any> {
    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async corroborateIncident(incidentId: string, notes?: string): Promise<any> {
    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/corroborate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ notes }),
    });
    return res.json();
  },

  async disputeIncident(incidentId: string, notes?: string, coordinates?: { lat: number; lng: number }): Promise<any> {
    const headers = await getAuthHeaders('CITIZEN');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/dispute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ notes, coordinates }),
    });
    return res.json();
  },

  async acceptResponsibility(incidentId: string, institutionName?: string): Promise<any> {
    const headers = await getAuthHeaders('INSTITUTION');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/accept`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ institutionName }),
    });
    return res.json();
  },

  async assignTechnician(incidentId: string, technicianId: string, technicianName: string): Promise<any> {
    const headers = await getAuthHeaders('INSTITUTION');
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/assign`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ technicianId, technicianName }),
    });
    return res.json();
  },

  // Repairs (Step 5)
  async submitRepairClaim(data: {
    incidentId: string;
    workDescription: string;
    partsReplaced: string[];
    evidenceMediaUrls?: string[];
  }): Promise<any> {
    const headers = await getAuthHeaders('TECHNICIAN');
    const res = await fetch(`${API_BASE_URL}/repairs`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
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
    const headers = await getAuthHeaders('VERIFIER');
    const res = await fetch(`${API_BASE_URL}/verification/${incidentId}/verify`, {
      method: 'POST',
      headers,
      body: JSON.stringify(verificationData),
    });
    return res.json();
  },

  // Funding & Escrow (Step 7)
  async listFundingPools(): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/funding/pools`);
    return res.json();
  },

  async releaseEscrow(escrowId: string): Promise<any> {
    const headers = await getAuthHeaders('FUNDER');
    const res = await fetch(`${API_BASE_URL}/funding/escrow/${escrowId}/release`, {
      method: 'POST',
      headers,
    });
    return res.json();
  },
};
