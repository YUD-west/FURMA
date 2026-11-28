import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../../db/prisma.js';
import { mockStore, safeDbQuery } from '../../db/mockStore.js';
import { config, isDatabaseConfigured } from '../../config/index.js';
import type { AuthenticatedRequest } from '../../middleware/auth.js';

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

  // Check if email already registered in database
  const existingUser = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });
  if (existingUser) {
    return res.status(409).json({ error: 'A user with this email address already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const newUser = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      passwordHash,
      fullName,
      role,
      phone,
      solanaPublicKey,
    },
  });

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

  try {
    let user: any = null;

    if (isDatabaseConfigured()) {
      try {
        user = await safeDbQuery<any>(
          () => prisma.user.findUnique({ where: { email: email.toLowerCase() } }),
          () => mockStore.findUserByEmail(email),
          2000
        );
      } catch {
        user = mockStore.findUserByEmail(email);
      }
    } else {
      user = mockStore.findUserByEmail(email);
    }

    if (!user) {
      user = mockStore.findUserByEmail(email);
    }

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
  } catch (error: any) {
    return res.status(500).json({ error: 'Authentication failed', details: error?.message });
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: Session missing' });
  }

  try {
    let user: any = null;
    try {
      user = await prisma.user.findUnique({
        where: { id: req.user.id },
      });
    } catch {
      user = mockStore.findUserById(req.user.id);
    }

    if (!user) {
      user = mockStore.findUserById(req.user.id);
    }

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
  } catch (error: any) {
    return res.status(500).json({ error: 'Failed to retrieve profile', details: error?.message });
  }
};
