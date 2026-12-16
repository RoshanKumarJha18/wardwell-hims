import { Router } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { validate } from '../middlewares/validate.js';
import { authenticate } from '../middlewares/auth.js';
import { login, logout, me, demo } from '../controllers/auth.js';
import { config } from '../config/env.js';
import { reviewerAccounts } from '../config/catalog.js';

export const authRoutes = Router();
const limit = rateLimit({
  windowMs: 15 * 60000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Try again later.' },
});
authRoutes.get('/options', (_req, res) => res.json({ demoAccess: config.demoAccess }));
authRoutes.post(
  '/login',
  limit,
  validate(z.strictObject({ email: z.email().max(180), password: z.string().min(1).max(128) })),
  login,
);
authRoutes.post(
  '/demo',
  limit,
  validate(z.strictObject({ role: z.enum(Object.keys(reviewerAccounts)) })),
  demo,
);
authRoutes.get('/me', authenticate, me);
authRoutes.post('/logout', logout);
