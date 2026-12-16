import bcrypt from 'bcryptjs';
import { User, Session } from '../models/index.js';
import {
  cookieName,
  cookieOptions,
  digestToken,
  openSession,
  publicUser,
} from '../services/auth.js';
import { reviewerAccounts } from '../config/catalog.js';
import { config } from '../config/env.js';
import { HttpError } from '../utils/errors.js';

export async function login(req, res) {
  const user = await User.findOne({ email: req.body.email.toLowerCase(), active: true }).select(
    '+passwordHash',
  );
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash)))
    throw new HttpError(401, 'Email or password is incorrect.');
  await openSession(user, req, res);
}
export async function demo(req, res) {
  if (!config.demoAccess) throw new HttpError(404, 'Reviewer access is disabled.');
  const user = await User.findOne({ email: reviewerAccounts[req.body.role], active: true });
  if (!user) throw new HttpError(503, 'Demo accounts have not been seeded.');
  await openSession(user, req, res);
}
export async function logout(req, res) {
  if (req.cookies[cookieName])
    await Session.deleteOne({ digest: digestToken(req.cookies[cookieName]) });
  res.clearCookie(cookieName, cookieOptions).sendStatus(204);
}
export const me = (req, res) => res.json({ user: publicUser(req.user) });
