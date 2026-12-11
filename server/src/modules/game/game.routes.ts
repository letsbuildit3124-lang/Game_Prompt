import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  Badge,
  Certificate,
  Challenge,
  Mission,
  UserBadge,
  UserProgress,
} from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';
import { initializeUserProgress } from '../auth/auth.service.js';
import { awardXpIdempotent } from '../progress/progress.service.js';
import { ForbiddenError } from '../../utils/errors.js';

export const gameRouter = Router();

const OBJECTIVE_XP: Record<string, number> = {
  s1_power_restored: 20,
  s1_circuit_calibrated: 25,
  s2_workbench_assembled: 30,
  s3_fewshot_fragments_loaded: 25,
  s4_investigation_verified: 35,
  s4_pipeline_sequenced: 35,
};

gameRouter.get('/state', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    await initializeUserProgress(userId);

    const [progress, missions, challenges, userBadges, allBadges, certificate] = await Promise.all([
      UserProgress.findOne({ userId }).lean(),
      Mission.find({ isPublished: true }).sort({ order: 1 }).lean(),
      Challenge.find({ isActive: true }).select('slug missionId order title type gameplayMode').lean(),
      UserBadge.find({ userId }).lean(),
      Badge.find().sort({ missionOrder: 1 }).lean(),
      Certificate.findOne({ userId }).lean(),
    ]);

    const unlockedSectors = (progress?.missions ?? [])
      .filter((m) => m.status !== 'locked')
      .map((m) => m.missionOrder);

    const completedChallengeSlugs = new Set<string>();
    const completedIdSet = new Set(
      (progress?.missions ?? []).flatMap((m) => (m.completedChallengeIds ?? []).map((id) => String(id)))
    );
    for (const ch of challenges) {
      if (completedIdSet.has(String(ch._id))) {
        completedChallengeSlugs.add(ch.slug);
      }
    }

    const earnedSlugs = new Set(userBadges.map((b) => b.badgeSlug));

    res.status(200).json({
      success: true,
      data: {
        gameState: progress?.gameState ?? {
          currentSector: 1,
          playerPosition: { x: 160, y: 300 },
          inventory: [],
          completedObjectives: [],
          soundEnabled: true,
        },
        totalXp: progress?.totalXp ?? 0,
        level: progress?.level ?? 1,
        missionsCompleted: progress?.missionsCompleted ?? 0,
        unlockedSectors: unlockedSectors.length > 0 ? unlockedSectors : [1],
        completedChallengeSlugs: Array.from(completedChallengeSlugs),
        missions: missions.map((m) => {
          const mp = progress?.missions.find((p) => String(p.missionId) === String(m._id));
          return {
            order: m.order,
            slug: m.slug,
            title: m.title,
            status: mp?.status ?? (m.order === 1 ? 'available' : 'locked'),
          };
        }),
        badges: allBadges.map((b) => ({
          slug: b.slug,
          name: b.name,
          earned: earnedSlugs.has(b.slug),
        })),
        certificateId: certificate?.certificateId ?? null,
      },
    });
  } catch (err) {
    next(err);
  }
});

const checkpointSchema = z.object({
  currentSector: z.number().int().min(1).max(4).optional(),
  playerPosition: z
    .object({
      x: z.number().min(0).max(2000),
      y: z.number().min(0).max(2000),
    })
    .optional(),
  inventory: z.array(z.string().max(60)).max(30).optional(),
  completedObjective: z.string().max(80).optional(),
  soundEnabled: z.boolean().optional(),
});

gameRouter.post('/checkpoint', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const input = checkpointSchema.parse(req.body);

    await initializeUserProgress(userId);
    const progress = await UserProgress.findOne({ userId });
    if (!progress) {
      res.status(200).json({ success: true, data: { xpAwarded: 0 } });
      return;
    }

    if (input.currentSector !== undefined) {
      const mEntry = progress.missions.find((m) => m.missionOrder === input.currentSector);
      if (mEntry && mEntry.status === 'locked') {
        throw new ForbiddenError(`Sector ${input.currentSector} is locked.`);
      }
      progress.gameState.currentSector = input.currentSector;
    }

    if (input.playerPosition) {
      progress.gameState.playerPosition = input.playerPosition;
    }

    if (input.inventory) {
      progress.gameState.inventory = Array.from(new Set(input.inventory));
    }

    if (input.soundEnabled !== undefined) {
      progress.gameState.soundEnabled = input.soundEnabled;
    }

    let xpAwarded = 0;
    if (input.completedObjective) {
      if (!progress.gameState.completedObjectives.includes(input.completedObjective)) {
        progress.gameState.completedObjectives.push(input.completedObjective);
      }

      const objXp = OBJECTIVE_XP[input.completedObjective] ?? 0;
      if (objXp > 0) {
        xpAwarded = await awardXpIdempotent({
          userId,
          amount: objXp,
          sourceType: 'challenge_completion',
          referenceKey: `objective:${input.completedObjective}`,
          description: `Facility objective restored: ${input.completedObjective}`,
        });
      }
    }

    await progress.save();

    const refreshed = await UserProgress.findOne({ userId }).lean();

    res.status(200).json({
      success: true,
      data: {
        gameState: refreshed?.gameState,
        totalXp: refreshed?.totalXp ?? progress.totalXp,
        level: refreshed?.level ?? progress.level,
        xpAwarded,
      },
    });
  } catch (err) {
    next(err);
  }
});
