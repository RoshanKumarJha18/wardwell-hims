import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { backendPath, config } from './config/env.js';
import { authRoutes } from './routes/auth.js';
import { directoryRoutes } from './routes/directory.js';
import { outpatientRoutes } from './routes/outpatient.js';
import { inpatientRoutes } from './routes/inpatient.js';
import { authenticate, allow } from './middlewares/auth.js';
import { errors } from './middlewares/errors.js';
import { overview } from './controllers/operations.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', config.trustProxyHops);
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
  }),
);
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', (req, res, next) => {
  // A cross-site HTML form cannot set this header. No cross-origin API access is granted.
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('X-Wardwell-Client') !== 'web') {
    return res.status(403).json({ error: 'Missing application request header.' });
  }
  next();
});
app.use(express.json({ limit: '64kb' }), cookieParser());
app.get('/api/health', (_req, res) => {
  const up = mongoose.connection.readyState === 1;
  res
    .status(up ? 200 : 503)
    .json({ service: 'wardwell', database: up ? 'connected' : 'unavailable' });
});
app.use('/api/auth', authRoutes);
app.use('/api', authenticate);
app.get('/api/overview', allow('Admin', 'Reception'), overview);
app.use('/api/appointments', outpatientRoutes);
app.use('/api', directoryRoutes, inpatientRoutes);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found.' }));
const dist = backendPath('../frontend/dist');
if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist));
  app.get('/{*path}', (_req, res) => res.sendFile(join(dist, 'index.html')));
}
app.use(errors);
