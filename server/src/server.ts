import { env } from './config/env.js';
import { connectDatabase } from './database/connection.js';
import { seedDatabase } from './database/seedData.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  // Seed core missions, challenges, and badges on startup (and demo users in dev)
  await seedDatabase({ seedDemoUsers: env.NODE_ENV !== 'production' });

  const app = createApp();

  app.listen(env.PORT, () => {
    logger.info(
      { port: env.PORT, env: env.NODE_ENV, model: env.GEMINI_MODEL },
      'PROMPT QUEST API server listening'
    );
  });
}

bootstrap().catch((err) => {
  logger.error({ err }, 'Fatal error during server startup');
  process.exit(1);
});
