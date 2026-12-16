import { writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { backendPath } from '../src/config/env.js';

try {
  const password = randomBytes(15).toString('base64url');
  await writeFile(
    backendPath('.env'),
    [
      'MONGODB_URI=mongodb://127.0.0.1:27017/wardwell_demo',
      'PORT=4000',
      'DEMO_ACCESS=true',
      'DEMO_PASSWORD=' + password,
      '',
    ].join('\n'),
    { flag: 'wx', mode: 0o600 },
  );
  console.log('Created backend/.env with a generated reviewer password.');
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
  console.log('Using existing backend/.env.');
}
