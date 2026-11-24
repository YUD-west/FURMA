import type { Incident, WaterPoint } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1';

export const api = {
  async getWaterPoints(): Promise<WaterPoint[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/water-points`);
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
      ];
    }
  },

  async getIncidents(): Promise<Incident[]> {
    try {
      const res = await fetch(`${API_BASE_URL}/incidents`);
      const json = await res.json();
      return json.data || [];
    } catch {
      return [
        {
          id: 'inc-101',
          ticketNumber: 'FURMA-2026-001',
          waterPointId: 'wp-am-01',
          waterPointName: 'Ambo Kebele 02 Community Well',
          status: 'REPAIR_CLAIMED',
          description: 'Pump handle snapped and cylinder seal leaking.',
          breakageCategory: 'PUMP_FAILURE',
          evidenceMediaUrls: ['/assets/evidence/broken-handle.jpg'],
          corroborationCount: 5,
          responsibleInstitution: 'Ambo Water & Energy Bureau',
          assignedTechnician: 'Desta Alemayehu',
          createdAt: new Date().toISOString(),
        },
      ];
    }
  },

  async reportIncident(data: Partial<Incident>): Promise<Incident> {
    const res = await fetch(`${API_BASE_URL}/incidents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async submitVerification(incidentId: string, verificationData: any): Promise<any> {
    const res = await fetch(`${API_BASE_URL}/verification/${incidentId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(verificationData),
    });
    return res.json();
  },
};
