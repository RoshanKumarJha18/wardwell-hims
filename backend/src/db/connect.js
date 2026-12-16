import mongoose from 'mongoose';
import { config } from '../config/env.js';
import '../models/index.js';

export async function connectDatabase(uri = config.mongoUri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  // Wait for unique indexes before accepting writes, including on a fresh deployment.
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
}
