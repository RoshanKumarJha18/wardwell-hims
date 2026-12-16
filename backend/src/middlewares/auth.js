import { cookieName, digestToken } from '../services/auth.js';
import { Session } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

export async function authenticate(req, _res, next) {
  const token = req.cookies[cookieName];
  const session =
    token &&
    (await Session.findOne({ digest: digestToken(token), expiresAt: { $gt: new Date() } }).populate(
      'userId',
    ));
  if (!session?.userId?.active) throw new HttpError(401, 'Sign in to open your workspace.');
  req.user = session.userId;
  next();
}
export const allow =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role))
      throw new HttpError(403, 'Your role does not have access to this action.');
    next();
  };
