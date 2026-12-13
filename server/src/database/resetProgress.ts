import { connectDatabase, disconnectDatabase } from './connection.js';
import {
  User,
  UserProgress,
  ChallengeAttempt,
  EvaluationResult,
  UserBadge,
  XPTransaction,
  Certificate,
} from './models/index.js';
import { initializeUserProgress } from '../modules/auth/auth.service.js';
import { logger } from '../utils/logger.js';

async function main(): Promise<void> {
  try {
    await connectDatabase();

    await Promise.all([
      ChallengeAttempt.deleteMany({}),
      EvaluationResult.deleteMany({}),
      UserBadge.deleteMany({}),
      XPTransaction.deleteMany({}),
      Certificate.deleteMany({}),
      UserProgress.deleteMany({}),
    ]);

    const users = await User.find({}).select('_id email').lean();
    for (const u of users) {
      await initializeUserProgress(String(u._id));
    }

    logger.info({ resetUsersCount: users.length }, 'All user progress erased and re-initialized');
  } catch (err) {
    logger.error({ err }, 'Failed to reset user progress');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main();
