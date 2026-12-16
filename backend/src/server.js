import mongoose from 'mongoose';
import { app } from './app.js';
import { config } from './config/env.js';
import { connectDatabase } from './db/connect.js';

try {
  await connectDatabase();
  const server = app.listen(config.port, () =>
    console.log('Wardwell API listening on port', config.port),
  );
  const stop = () =>
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
} catch (error) {
  console.error('Startup failed. Check MongoDB connectivity and indexes.', error.name);
  process.exitCode = 1;
  await mongoose.disconnect();
}
