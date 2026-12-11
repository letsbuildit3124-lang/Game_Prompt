import { Router, Response, NextFunction } from 'express';
import { UserProgress } from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';

export const leaderboardRouter = Router();

leaderboardRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const topProgress = await UserProgress.find()
      .sort({ totalXp: -1, missionsCompleted: -1, updatedAt: 1 })
      .limit(25)
      .populate('userId', 'displayName role')
      .lean();

    const entries = topProgress
      .filter((entry) => entry.userId && typeof entry.userId === 'object')
      .map((entry, idx) => {
        const userDoc = entry.userId as unknown as {
          _id: unknown;
          displayName: string;
          role: string;
        };
        return {
          rank: idx + 1,
          displayName: userDoc.displayName,
          totalXp: entry.totalXp,
          level: entry.level,
          missionsCompleted: entry.missionsCompleted,
          isCurrentUser: String(userDoc._id) === req.user!.id,
        };
      });

    res.status(200).json({
      success: true,
      data: { leaderboard: entries },
    });
  } catch (err) {
    next(err);
  }
});
