import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

export const backendPath = (relative) =>
  fileURLToPath(new URL('../../' + relative, import.meta.url));
dotenv.config({ path: backendPath('.env'), quiet: true });

export const config = {
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/wardwell_demo',
  port: Number(process.env.PORT || 4000),
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS || 0),
  production: process.env.NODE_ENV === 'production',
  demoAccess: process.env.DEMO_ACCESS === 'true',
  sessionMs: 8 * 60 * 60 * 1000,
};
