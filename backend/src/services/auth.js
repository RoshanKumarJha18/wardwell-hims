import { createHash, randomBytes } from 'node:crypto';
import { Session } from '../models/index.js';
import { config } from '../config/env.js';

export const cookieName = 'wardwell_session';
export const digestToken = (token) => createHash('sha256').update(token).digest('hex');
export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.production,
  path: '/',
};
export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    doctorId: user.doctorId,
  };
}
export async function openSession(user, req, res) {
  const token = randomBytes(32).toString('hex');
  if (req.cookies[cookieName])
    await Session.deleteOne({ digest: digestToken(req.cookies[cookieName]) });
  await Session.create({
    digest: digestToken(token),
    userId: user._id,
    expiresAt: new Date(Date.now() + config.sessionMs),
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: config.sessionMs });
  res.json({ user: publicUser(user) });
}
