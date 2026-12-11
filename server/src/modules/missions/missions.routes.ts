import { Router, Response, NextFunction } from 'express';
import { Challenge, Mission, UserProgress } from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';
import { NotFoundError } from '../../utils/errors.js';
import { initializeUserProgress } from '../auth/auth.service.js';

export const missionsRouter = Router();

// Public preview for landing page
missionsRouter.get('/preview', async (_req, res: Response, next: NextFunction) => {
  try {
    const missions = await Mission.find({ isPublished: true })
      .sort({ order: 1 })
      .select('slug order weekLabel title subtitle difficulty estimatedMinutes xpReward badgeSlug')
      .lean();
    res.status(200).json({ success: true, data: { missions } });
  } catch (err) {
    next(err);
  }
});

// Authenticated list of missions with user's unlock/completion state
missionsRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await initializeUserProgress(userId);

    const [missions, progress, challenges] = await Promise.all([
      Mission.find({ isPublished: true }).sort({ order: 1 }).lean(),
      UserProgress.findOne({ userId }).lean(),
      Challenge.find({ isActive: true }).select('missionId slug order title type xpReward').sort({ order: 1 }).lean(),
    ]);

    const progressMap = new Map(
      (progress?.missions ?? []).map((m) => [String(m.missionId), m])
    );

    const enriched = missions.map((mission) => {
      const mProg = progressMap.get(String(mission._id));
      const missionChallenges = challenges.filter(
        (c) => String(c.missionId) === String(mission._id)
      );
      const completedIds = new Set((mProg?.completedChallengeIds ?? []).map((id) => String(id)));

      return {
        ...mission,
        status: mProg?.status ?? (mission.order === 1 ? 'available' : 'locked'),
        completedChallengesCount: completedIds.size,
        totalChallengesCount: missionChallenges.length,
        challenges: missionChallenges.map((c) => ({
          ...c,
          completed: completedIds.has(String(c._id)),
        })),
      };
    });

    res.status(200).json({ success: true, data: { missions: enriched } });
  } catch (err) {
    next(err);
  }
});

// Mission detail by slug
missionsRouter.get('/:slug', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await initializeUserProgress(userId);

    const mission = await Mission.findOne({ slug: req.params.slug, isPublished: true }).lean();
    if (!mission) {
      throw new NotFoundError('Mission not found');
    }

    const [progress, challenges] = await Promise.all([
      UserProgress.findOne({ userId }).lean(),
      Challenge.find({ missionId: mission._id, isActive: true })
        .select('slug order title type xpReward bonusXp passingScore simulationEnabled')
        .sort({ order: 1 })
        .lean(),
    ]);

    const mProg = progress?.missions.find((m) => String(m.missionId) === String(mission._id));
    const completedIds = new Set((mProg?.completedChallengeIds ?? []).map((id) => String(id)));

    res.status(200).json({
      success: true,
      data: {
        mission: {
          ...mission,
          status: mProg?.status ?? (mission.order === 1 ? 'available' : 'locked'),
          completedChallengesCount: completedIds.size,
          totalChallengesCount: challenges.length,
          challenges: challenges.map((c) => ({
            ...c,
            completed: completedIds.has(String(c._id)),
          })),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
