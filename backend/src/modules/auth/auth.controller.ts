import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../../config/index.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

// In-memory persistent user store for development / offline operation, syncing with Prisma
interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: 'CITIZEN' | 'TECHNICIAN' | 'INSTITUTION' | 'VERIFIER' | 'FUNDER' | 'ADMIN';
  phone?: string;
  solanaPublicKey?: string;
  organizationId?: string;
  createdAt: string;
}

// Pre-seeded demo actors for verifiable end-to-end testing across all 5 roles
export const userDatabase: StoredUser[] = [
  {
    id: 'usr-citizen-01',
    email: 'chala@ambo.et',
    passwordHash: bcrypt.hashSync('WaterPass2026!', 10),
    fullName: 'Chala Dibaba',
    role: 'CITIZEN',
    phone: '+251911223344',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'usr-institution-01',
    email: 'waterboard@ambo.gov.et',
    passwordHash: bcrypt.hashSync('WaterPass2026!', 10),
    fullName: 'Ambo Water & Energy Bureau',
    role: 'INSTITUTION',
    organizationId: 'org-ambo-water',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'usr-tech-01',
    email: 'desta.tech@ambo.et',
    passwordHash: bcrypt.hashSync('WaterPass2026!', 10),
    fullName: 'Desta Alemayehu (Certified Pump Tech)',
    role: 'TECHNICIAN',
    phone: '+251922334455',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'usr-verifier-01',
    email: 'meron.verifier@waterwitness.org',
    passwordHash: bcrypt.hashSync('WaterPass2026!', 10),
    fullName: 'Meron Tadesse (Independent Field Auditor)',
    role: 'VERIFIER',
    phone: '+251933445566',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'usr-funder-01',
    email: 'grants@oromia-waterfund.org',
    passwordHash: bcrypt.hashSync('WaterPass2026!', 10),
    fullName: 'Oromia Rural Water Restoration Fund',
    role: 'FUNDER',
    createdAt: new Date().toISOString(),
  },
];

const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  fullName: z.string().min(2, 'Full name is required'),
  role: z.enum(['CITIZEN', 'TECHNICIAN', 'INSTITUTION', 'VERIFIER', 'FUNDER', 'ADMIN']).default('CITIZEN'),
  phone: z.string().optional(),
  solanaPublicKey: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

export const register = async (req: Request, res: Response) => {
  const parseResult = registerSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parseResult.error.format(),
    });
  }

  const { email, password, fullName, role, phone, solanaPublicKey } = parseResult.data;

  // Check if email already registered
  const existingUser = userDatabase.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existingUser) {
    return res.status(409).json({ error: 'A user with this email address already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser: StoredUser = {
    id: `usr-${Date.now()}`,
    email: email.toLowerCase(),
    passwordHash,
    fullName,
    role,
    phone,
    solanaPublicKey,
    createdAt: new Date().toISOString(),
  };

  userDatabase.push(newUser);

  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  return res.status(201).json({
    message: 'User registered successfully',
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      fullName: newUser.fullName,
      role: newUser.role,
      phone: newUser.phone,
      solanaPublicKey: newUser.solanaPublicKey,
    },
  });
};

export const login = async (req: Request, res: Response) => {
  const parseResult = loginSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: 'Validation Error',
      details: parseResult.error.format(),
    });
  }

  const { email, password } = parseResult.data;
  const user = userDatabase.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    config.jwtSecret,
    { expiresIn: '7d' }
  );

  return res.json({
    message: 'Authentication successful',
    token,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      phone: user.phone,
      solanaPublicKey: user.solanaPublicKey,
    },
  });
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: Session missing' });
  }

  const user = userDatabase.find((u) => u.id === req.user?.id);
  if (!user) {
    return res.status(404).json({ error: 'User profile not found' });
  }

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      phone: user.phone,
      solanaPublicKey: user.solanaPublicKey,
      organizationId: user.organizationId,
    },
  });
};
