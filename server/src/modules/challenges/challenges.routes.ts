import { Router, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import { Challenge, ChallengeAttempt, Mission, UserProgress } from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { initializeUserProgress } from '../auth/auth.service.js';
import {
  submitChallengeAttempt,
  submitChallengeSchema,
} from './challengeSubmission.service.js';

export const challengesRouter = Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many submissions in a short window. Your prompt is saved—please wait a moment.',
    },
  },
});

// Get challenge details (strips correct answer flags so learners cannot cheat via DevTools)
challengesRouter.get('/:slug', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const challenge = await Challenge.findOne({ slug: req.params.slug, isActive: true }).lean();
    if (!challenge) {
      throw new NotFoundError('Challenge not found');
    }

    const mission = await Mission.findById(challenge.missionId).lean();
    if (!mission) {
      throw new NotFoundError('Mission not found');
    }

    await initializeUserProgress(userId);
    const progress = await UserProgress.findOne({ userId }).lean();
    const mProg = progress?.missions.find((m) => String(m.missionId) === String(mission._id));
    if (mProg?.status === 'locked') {
      throw new ForbiddenError('Complete the previous mission to unlock this challenge.');
    }

    const attempts = await ChallengeAttempt.find({
      userId,
      challengeId: challenge._id,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('evaluationResultId')
      .lean();

    const safeChallenge = {
      _id: challenge._id,
      slug: challenge.slug,
      order: challenge.order,
      title: challenge.title,
      type: challenge.type,
      gameplayMode: challenge.gameplayMode,
      diagnosticReport: challenge.diagnosticReport,
      assemblyBlocks: challenge.assemblyBlocks?.map((b) => ({
        id: b.id,
        category: b.category,
        label: b.label,
        snippet: b.snippet,
      })),
      detectiveClues: challenge.detectiveClues?.map((c) => ({
        id: c.id,
        claimText: c.claimText,
      })),
      decisionBranches: challenge.decisionBranches?.map((d) => ({
        id: d.id,
        actionLabel: d.actionLabel,
      })),
      instructions: challenge.instructions,
      scenario: challenge.scenario,
      starterPrompt: challenge.starterPrompt,
      hints: challenge.hints,
      xpReward: challenge.xpReward,
      bonusXp: challenge.bonusXp,
      passingScore: challenge.passingScore,
      maxAttempts: challenge.maxAttempts,
      simulationEnabled: challenge.simulationEnabled,
      rubricVersion: challenge.rubricVersion,
      rubricCriteria: challenge.rubricCriteria,
      options: challenge.options?.map((o) => ({ id: o.id, text: o.text })),
      matchPairs: challenge.matchPairs,
    };

    const siblingChallenges = await Challenge.find({ missionId: mission._id, isActive: true })
      .sort({ order: 1 })
      .select('slug order title')
      .lean();

    res.status(200).json({
      success: true,
      data: {
        mission: {
          slug: mission.slug,
          order: mission.order,
          title: mission.title,
        },
        challenge: safeChallenge,
        siblingChallenges,
        attempts,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Submit a challenge attempt
challengesRouter.post(
  '/:slug/submit',
  requireAuth,
  submitLimiter,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const input = submitChallengeSchema.parse(req.body);
      const result = await submitChallengeAttempt({
        userId: req.user!.id,
        challengeSlug: String(req.params.slug),
        input,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
);
