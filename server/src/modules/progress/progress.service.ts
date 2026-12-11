import { v4 as uuidv4 } from 'uuid';
import {
  Badge,
  Certificate,
  Challenge,
  Mission,
  User,
  UserBadge,
  UserProgress,
  XPTransaction,
} from '../../database/models/index.js';
import { initializeUserProgress } from '../auth/auth.service.js';

export function calculateLevel(totalXp: number): number {
  return Math.floor(totalXp / 150) + 1;
}

export async function awardXpIdempotent(params: {
  userId: string;
  amount: number;
  sourceType:
    | 'challenge_completion'
    | 'challenge_excellence_bonus'
    | 'mission_completion'
    | 'admin_adjustment';
  referenceKey: string;
  description: string;
}): Promise<number> {
  if (params.amount <= 0) return 0;

  try {
    await XPTransaction.create({
      userId: params.userId,
      amount: params.amount,
      sourceType: params.sourceType,
      referenceKey: params.referenceKey,
      description: params.description,
    });
  } catch (err: unknown) {
    // Duplicate key => already awarded
    if (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code: unknown }).code === 11000
    ) {
      return 0;
    }
    throw err;
  }

  const progress = await UserProgress.findOne({ userId: params.userId });
  if (progress) {
    progress.totalXp += params.amount;
    progress.level = calculateLevel(progress.totalXp);
    await progress.save();
  }

  return params.amount;
}

export async function recordChallengeCompletion(params: {
  userId: string;
  missionId: string;
  challengeId: string;
  challengeTitle: string;
  score: number;
  baseXp: number;
  bonusXp: number;
  hintsUsed: number;
}): Promise<{
  xpAwarded: number;
  missionCompletedNow: boolean;
  badgeAwarded?: { slug: string; name: string };
  certificateIssued?: { certificateId: string };
}> {
  const { userId, missionId, challengeId, challengeTitle, score, baseXp, bonusXp, hintsUsed } =
    params;

  await initializeUserProgress(userId);

  let xpAwarded = 0;

  // 1. Base challenge completion XP (idempotent)
  xpAwarded += await awardXpIdempotent({
    userId,
    amount: baseXp,
    sourceType: 'challenge_completion',
    referenceKey: `challenge:${challengeId}`,
    description: `Completed challenge: ${challengeTitle}`,
  });

  // 2. Excellence bonus XP if score >= 85 (reduced by hints used, never negative)
  if (score >= 85 && bonusXp > 0) {
    const netBonus = Math.max(0, bonusXp - hintsUsed * 5);
    if (netBonus > 0) {
      xpAwarded += await awardXpIdempotent({
        userId,
        amount: netBonus,
        sourceType: 'challenge_excellence_bonus',
        referenceKey: `challenge_bonus:${challengeId}`,
        description: `Excellence bonus on: ${challengeTitle}`,
      });
    }
  }

  const progress = await UserProgress.findOne({ userId });
  if (!progress) {
    return { xpAwarded, missionCompletedNow: false };
  }

  const missionEntry = progress.missions.find((m) => String(m.missionId) === String(missionId));
  if (!missionEntry) {
    return { xpAwarded, missionCompletedNow: false };
  }

  if (missionEntry.status === 'available' || missionEntry.status === 'locked') {
    missionEntry.status = 'in_progress';
    missionEntry.startedAt = missionEntry.startedAt ?? new Date();
  }

  const alreadyCompleted = missionEntry.completedChallengeIds.some(
    (id) => String(id) === String(challengeId)
  );
  if (!alreadyCompleted) {
    missionEntry.completedChallengeIds.push(challengeId as never);
  }

  const prevBest = missionEntry.bestScores.get(String(challengeId)) ?? 0;
  if (score > prevBest) {
    missionEntry.bestScores.set(String(challengeId), score);
  }

  if (xpAwarded > 0) {
    progress.recentActivity.unshift({
      type: 'challenge_completed',
      title: `Completed "${challengeTitle}" (${score}%)`,
      xpDelta: xpAwarded,
      timestamp: new Date(),
    });
    progress.recentActivity = progress.recentActivity.slice(0, 15);
  }

  // Check if all active challenges in this mission are now completed
  const allMissionChallenges = await Challenge.find({ missionId, isActive: true }).lean();
  const completedSet = new Set(missionEntry.completedChallengeIds.map((id) => String(id)));
  const allDone =
    allMissionChallenges.length > 0 &&
    allMissionChallenges.every((c) => completedSet.has(String(c._id)));

  let missionCompletedNow = false;
  let badgeAwarded: { slug: string; name: string } | undefined;
  let certificateIssued: { certificateId: string } | undefined;

  if (allDone && missionEntry.status !== 'completed') {
    missionEntry.status = 'completed';
    missionEntry.completedAt = new Date();
    missionCompletedNow = true;

    const mission = await Mission.findById(missionId).lean();
    if (mission) {
      const missionXp = await awardXpIdempotent({
        userId,
        amount: mission.xpReward,
        sourceType: 'mission_completion',
        referenceKey: `mission:${missionId}`,
        description: `Completed Mission ${mission.order}: ${mission.title}`,
      });
      xpAwarded += missionXp;

      progress.totalXp += missionXp;
      progress.level = calculateLevel(progress.totalXp);

      progress.recentActivity.unshift({
        type: 'mission_completed',
        title: `Mission ${mission.order} Complete: ${mission.title}`,
        xpDelta: missionXp,
        timestamp: new Date(),
      });

      // Award mission badge
      const badge = await Badge.findOne({ slug: mission.badgeSlug }).lean();
      if (badge) {
        try {
          await UserBadge.create({
            userId,
            badgeId: badge._id,
            badgeSlug: badge.slug,
          });
          badgeAwarded = { slug: badge.slug, name: badge.name };
          progress.recentActivity.unshift({
            type: 'badge_earned',
            title: `Earned badge: ${badge.name}`,
            xpDelta: 0,
            timestamp: new Date(),
          });
        } catch {
          // Badge already awarded
        }
      }

      // Unlock next mission
      const nextEntry = progress.missions.find((m) => m.missionOrder === mission.order + 1);
      if (nextEntry && nextEntry.status === 'locked') {
        nextEntry.status = 'available';
        progress.currentMissionOrder = nextEntry.missionOrder;
      }
    }

    progress.missionsCompleted = progress.missions.filter((m) => m.status === 'completed').length;
    progress.recentActivity = progress.recentActivity.slice(0, 15);
  }

  await progress.save();

  // Check if all 4 missions are completed -> issue Certificate
  if (progress.missionsCompleted >= 4) {
    const existingCert = await Certificate.findOne({ userId }).lean();
    if (!existingCert) {
      const user = await User.findById(userId).lean();
      const certId = `PQ-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`;
      await Certificate.create({
        certificateId: certId,
        userId,
        learnerDisplayName: user?.displayName ?? 'Prompt Engineer',
        totalXpAtIssue: progress.totalXp,
      });
      certificateIssued = { certificateId: certId };
      progress.recentActivity.unshift({
        type: 'certificate_issued',
        title: 'Earned Certified Prompt Engineer Certificate',
        xpDelta: 0,
        timestamp: new Date(),
      });
      progress.recentActivity = progress.recentActivity.slice(0, 15);
      await progress.save();
    }
  }

  return {
    xpAwarded,
    missionCompletedNow,
    badgeAwarded,
    certificateIssued,
  };
}
