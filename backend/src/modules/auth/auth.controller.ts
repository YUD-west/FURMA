import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';

export const register = async (req: Request, res: Response) => {
  const { email, password, fullName, role, phone, solanaPublicKey } = req.body;
  // In production, persists via Prisma and hashes password with bcrypt
  const token = jwt.sign(
    { id: 'mock-user-id', email, role: role || 'CITIZEN' },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  return res.status(201).json({
    message: 'User registered successfully',
    token,
    user: { email, fullName, role: role || 'CITIZEN', solanaPublicKey },
  });
};

export const login = async (req: Request, res: Response) => {
  const { email } = req.body;
  const token = jwt.sign(
    { id: 'mock-user-id', email, role: 'CITIZEN' },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  return res.json({
    token,
    user: { id: 'mock-user-id', email, role: 'CITIZEN' },
  });
};
