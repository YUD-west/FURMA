import { Request, Response } from 'express';

export const listWaterPoints = async (req: Request, res: Response) => {
  return res.json({
    data: [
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
        id: 'wp-am-02',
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
    ],
  });
};

export const createWaterPoint = async (req: Request, res: Response) => {
  return res.status(201).json({
    message: 'Water point registered',
    waterPoint: req.body,
  });
};
