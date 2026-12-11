import dns from 'dns';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

let memoryServer: { stop: () => Promise<unknown>; getUri: () => string } | null = null;

export async function connectDatabase(customUri?: string): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = customUri || env.MONGODB_URI;

  if (!customUri && env.USE_IN_MEMORY_DB) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const ms = await MongoMemoryServer.create();
    memoryServer = ms;
    uri = ms.getUri();
    logger.info('Connected to in-memory MongoDB instance (USE_IN_MEMORY_DB=true)');
  } else if (uri.startsWith('mongodb+srv://')) {
    // Bypass local router/ISP DNS SRV timeouts on Windows Node.js
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  await mongoose.connect(uri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 5000,
  });

  logger.info({ dbName: mongoose.connection.name }, 'MongoDB connected');
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
