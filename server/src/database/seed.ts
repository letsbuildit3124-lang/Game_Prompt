import { connectDatabase, disconnectDatabase } from './connection.js';
import { seedDatabase } from './seedData.js';
import { logger } from '../utils/logger.js';

async function main(): Promise<void> {
  try {
    await connectDatabase();
    await seedDatabase({ seedDemoUsers: true });
    logger.info('Seed script finished successfully.');
  } catch (err) {
    logger.error({ err }, 'Seed script failed');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main();
