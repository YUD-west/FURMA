import type { Incident, WaterPoint } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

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
    const res = await fetch(`${API_BASE_URL}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async corroborateIncident(incidentId: string, notes?: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/corroborate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes }),
    });
    return res.json();
  },

  async acceptResponsibility(incidentId: string, institutionName?: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/accept`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ institutionName }),
    });
    return res.json();
  },

  async assignTechnician(incidentId: string, technicianId: string, technicianName: string): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/incidents/${incidentId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch(`${API_BASE_URL}/repairs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch(`${API_BASE_URL}/verification/${incidentId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch(`${API_BASE_URL}/funding/escrow/${escrowId}/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return res.json();
  },
};
