import { Router, Response, NextFunction } from 'express';
import { Badge, Certificate, Challenge, UserBadge, UserProgress } from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';
import { initializeUserProgress } from '../auth/auth.service.js';

export const progressRouter = Router();

progressRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await initializeUserProgress(userId);

    const [progress, userBadges, allBadges, totalChallenges, certificate] = await Promise.all([
      UserProgress.findOne({ userId }).lean(),
      UserBadge.find({ userId }).lean(),
      Badge.find().sort({ missionOrder: 1 }).lean(),
      Challenge.countDocuments({ isActive: true }),
      Certificate.findOne({ userId }).lean(),
    ]);

    const completedChallengesCount = (progress?.missions ?? []).reduce(
      (sum, m) => sum + (m.completedChallengeIds?.length ?? 0),
      0
    );

    const overallProgressPercent =
      totalChallenges > 0 ? Math.round((completedChallengesCount / totalChallenges) * 100) : 0;

    const earnedSlugs = new Set(userBadges.map((ub) => ub.badgeSlug));

    res.status(200).json({
      success: true,
      data: {
        progress: {
          totalXp: progress?.totalXp ?? 0,
          level: progress?.level ?? 1,
          missionsCompleted: progress?.missionsCompleted ?? 0,
          currentMissionOrder: progress?.currentMissionOrder ?? 1,
          completedChallengesCount,
          totalChallengesCount: totalChallenges,
          overallProgressPercent,
          recentActivity: progress?.recentActivity ?? [],
        },
        badges: allBadges.map((b) => ({
          ...b,
          earned: earnedSlugs.has(b.slug),
          awardedAt: userBadges.find((ub) => ub.badgeSlug === b.slug)?.awardedAt ?? null,
        })),
        certificate: certificate ?? null,
      },
    });
  } catch (err) {
    next(err);
  }
});
