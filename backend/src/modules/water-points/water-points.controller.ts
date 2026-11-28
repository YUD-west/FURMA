import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../../db/prisma.js';
import { mockStore, safeDbQuery } from '../../db/mockStore.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

const createWaterPointSchema = z.object({
  name: z.string().min(3, 'Water point name must be at least 3 characters'),
  code: z.string().min(3, 'Water point code must be at least 3 characters'),
  region: z.string().min(2, 'Region is required'),
  woreda: z.string().min(2, 'Woreda is required'),
  kebele: z.string().min(2, 'Kebele is required'),
  latitude: z.number().min(3.0, 'Latitude must be within Ethiopia (min 3.0)').max(15.0, 'Latitude must be within Ethiopia (max 15.0)'),
  longitude: z.number().min(32.5, 'Longitude must be within Ethiopia (min 32.5)').max(48.5, 'Longitude must be within Ethiopia (max 48.5)'),
  hardwareType: z.string().min(2, 'Hardware type is required'),
  functionalState: z.enum(['FUNCTIONAL', 'PARTIALLY_FUNCTIONAL', 'NON_FUNCTIONAL']).default('FUNCTIONAL'),
  organizationId: z.string().optional(),
});

let cachedWaterPoints: any[] | null = null;

export const invalidateWaterPointsCache = () => {
  cachedWaterPoints = null;
};

export const listWaterPoints = async (req: Request, res: Response) => {
  if (cachedWaterPoints && cachedWaterPoints.length > 0) {
    return res.json({ data: cachedWaterPoints });
  }

  try {
    const points = await safeDbQuery(
      async () => {
        const waterPoints = await prisma.waterPoint.findMany({
          orderBy: { createdAt: 'asc' },
        });
        if (!waterPoints || waterPoints.length === 0) {
          return mockStore.waterPoints;
        }
        return waterPoints;
      },
      () => mockStore.waterPoints
    );
    cachedWaterPoints = points;
    return res.json({ data: points });
  } catch (error) {
    return res.json({ data: mockStore.waterPoints });
  }
};

export const createWaterPoint = async (req: AuthenticatedRequest, res: Response) => {
  const parseResult = createWaterPointSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Validation Error', details: parseResult.error.format() });
  }

  const { name, code, region, woreda, kebele, latitude, longitude, hardwareType, functionalState, organizationId } = parseResult.data;

  try {
    const waterPoint = await prisma.waterPoint.create({
      data: {
        name,
        code,
        region,
        woreda,
        kebele,
        latitude,
        longitude,
        hardwareType,
        functionalState,
        organizationId: organizationId || null,
      },
    });
    invalidateWaterPointsCache();
    return res.status(201).json({
      message: 'Water point registered successfully',
      waterPoint,
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(409).json({ error: `Water point code '${code}' is already registered.` });
    }
    return res.status(400).json({ error: 'Failed to create water point', details: error?.message });
  }
};

