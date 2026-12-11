import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  Challenge,
  ChallengeAttempt,
  EvaluationResult,
  GeminiRequestCache,
  GeminiUsage,
  Mission,
  User,
  UserProgress,
} from '../../database/models/index.js';
import { AuthenticatedRequest, requireAdmin, requireAuth } from '../../middleware/auth.middleware.js';
import { NotFoundError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { geminiConfigStore } from '../gemini/geminiConfig.service.js';
import { globalRateLimiter } from '../gemini/rateLimiter.service.js';
import { geminiRequestQueue } from '../gemini/requestQueue.service.js';
import { geminiCircuitBreaker } from '../gemini/circuitBreaker.service.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireAdmin);

adminRouter.get('/overview', async (_req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const [
      totalLearners,
      activeLearners,
      missions,
      progressDocs,
      attemptsCount,
      avgScoreAgg,
      weaknessesAgg,
      usageAgg,
      dailyUsageCount,
      modelBreakdown,
      cacheCount,
      challenges,
    ] = await Promise.all([
      User.countDocuments({ role: 'learner' }),
      User.countDocuments({ role: 'learner', lastActiveAt: { $gte: sevenDaysAgo } }),
      Mission.find().sort({ order: 1 }).lean(),
      UserProgress.find().select('missions totalXp missionsCompleted').lean(),
      ChallengeAttempt.countDocuments(),
      EvaluationResult.aggregate([
        { $group: { _id: null, avgScore: { $avg: '$score' }, count: { $sum: 1 } } },
      ]),
      EvaluationResult.aggregate([
        { $unwind: '$improvements' },
        { $group: { _id: '$improvements', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      GeminiUsage.aggregate([
        {
          $group: {
            _id: null,
            totalRequests: { $sum: 1 },
            cacheHits: { $sum: { $cond: [{ $eq: ['$status', 'cache_hit'] }, 1, 0] } },
            rateLimited429: { $sum: { $cond: [{ $eq: ['$status', 'rate_limited'] }, 1, 0] } },
            errors5xx: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$status', 'error'] }, { $gte: ['$httpStatus', 500] }] },
                  1,
                  0,
                ],
              },
            },
            estimatedTokens: { $sum: '$estimatedInputTokens' },
            actualInputTokens: { $sum: { $ifNull: ['$actualInputTokens', 0] } },
            actualOutputTokens: { $sum: { $ifNull: ['$actualOutputTokens', 0] } },
            avgLatencyMs: { $avg: '$latencyMs' },
          },
        },
      ]),
      GeminiUsage.countDocuments({ createdAt: { $gte: startOfDay } }),
      GeminiUsage.aggregate([
        { $group: { _id: '$modelName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      GeminiRequestCache.countDocuments(),
      Challenge.find().sort({ order: 1 }).select('slug title type xpReward passingScore simulationEnabled rubricVersion').lean(),
    ]);

    const missionStats = missions.map((m) => {
      let completed = 0;
      let inProgress = 0;
      for (const p of progressDocs) {
        const entry = p.missions.find((pm) => String(pm.missionId) === String(m._id));
        if (entry?.status === 'completed') completed += 1;
        else if (entry?.status === 'in_progress') inProgress += 1;
      }
      return {
        slug: m.slug,
        order: m.order,
        title: m.title,
        xpReward: m.xpReward,
        completedCount: completed,
        inProgressCount: inProgress,
      };
    });

    const usageSummary = usageAgg[0] ?? {
      totalRequests: 0,
      cacheHits: 0,
      rateLimited429: 0,
      errors5xx: 0,
      estimatedTokens: 0,
      actualInputTokens: 0,
      actualOutputTokens: 0,
      avgLatencyMs: 0,
    };

    const cacheHitRate =
      usageSummary.totalRequests > 0
        ? Math.round((usageSummary.cacheHits / usageSummary.totalRequests) * 100)
        : 0;

    res.status(200).json({
      success: true,
      data: {
        learners: {
          totalLearners,
          activeLearners,
          totalAttempts: attemptsCount,
          averagePromptScore: Math.round(avgScoreAgg[0]?.avgScore ?? 0),
        },
        missionStats,
        challenges,
        commonWeaknesses: weaknessesAgg.map((w) => ({
          weakness: w._id,
          count: w.count,
        })),
        gemini: {
          config: geminiConfigStore.get(),
          usage: {
            ...usageSummary,
            dailyRequests: dailyUsageCount,
            cacheHitRatePercent: cacheHitRate,
            cachedEntries: cacheCount,
            avgLatencyMs: Math.round(usageSummary.avgLatencyMs ?? 0),
            byModel: modelBreakdown.map((m) => ({ model: m._id, count: m.count })),
          },
          rateLimiter: globalRateLimiter.getStatus(),
          queue: geminiRequestQueue.getMetrics(),
          circuitBreaker: geminiCircuitBreaker.getState(),
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

const updateConfigSchema = z.object({
  maxRequestsPerMinute: z.number().int().min(1).max(300).optional(),
  maxTokensPerMinute: z.number().int().min(1000).max(2000000).optional(),
  maxDailyRequests: z.number().int().min(10).max(50000).optional(),
  maxConcurrentRequests: z.number().int().min(1).max(20).optional(),
  maxOutputTokens: z.number().int().min(128).max(4096).optional(),
  mockMode: z.boolean().optional(),
});

adminRouter.patch('/config', (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const patch = updateConfigSchema.parse(req.body);
    const updated = geminiConfigStore.update(patch);
    logger.info({ adminId: req.user!.id, patch }, 'Admin updated Gemini runtime budget');
    res.status(200).json({ success: true, data: { config: updated } });
  } catch (err) {
    next(err);
  }
});

const updateChallengeSchema = z.object({
  simulationEnabled: z.boolean().optional(),
  xpReward: z.number().int().min(0).max(1000).optional(),
  passingScore: z.number().int().min(10).max(100).optional(),
  rubricVersion: z.string().min(1).max(20).optional(),
});

adminRouter.patch('/challenges/:slug', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const patch = updateChallengeSchema.parse(req.body);
    const updated = await Challenge.findOneAndUpdate(
      { slug: req.params.slug },
      patch,
      { new: true }
    ).lean();
    if (!updated) throw new NotFoundError('Challenge not found');
    logger.info({ adminId: req.user!.id, slug: req.params.slug, patch }, 'Admin updated challenge');
    res.status(200).json({ success: true, data: { challenge: updated } });
  } catch (err) {
    next(err);
  }
});

const updateMissionSchema = z.object({
  xpReward: z.number().int().min(0).max(2000).optional(),
  isPublished: z.boolean().optional(),
});

adminRouter.patch('/missions/:slug', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const patch = updateMissionSchema.parse(req.body);
    const updated = await Mission.findOneAndUpdate(
      { slug: req.params.slug },
      patch,
      { new: true }
    ).lean();
    if (!updated) throw new NotFoundError('Mission not found');
    logger.info({ adminId: req.user!.id, slug: req.params.slug, patch }, 'Admin updated mission');
    res.status(200).json({ success: true, data: { mission: updated } });
  } catch (err) {
    next(err);
  }
});
