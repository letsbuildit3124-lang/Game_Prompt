import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { seedDatabase } from '../src/database/seedData.js';
import {
  Certificate,
  Challenge,
  Mission,
  User,
  UserBadge,
  UserProgress,
} from '../src/database/models/index.js';
import { registerUser } from '../src/modules/auth/auth.service.js';
import { submitChallengeAttempt } from '../src/modules/challenges/challengeSubmission.service.js';
import {
  awardXpIdempotent,
  recordChallengeCompletion,
} from '../src/modules/progress/progress.service.js';

let mongod: MongoMemoryServer;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabase({ seedDemoUsers: false });
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

describe('Game Progression, XP, Badges, and Certificates', () => {
  it('prevents duplicate XP awards for the same referenceKey', async () => {
    const { user } = await registerUser({
      email: 'xpuser@test.edu',
      password: 'Password123!',
      displayName: 'XP Tester',
    });

    const first = await awardXpIdempotent({
      userId: user.id,
      amount: 50,
      sourceType: 'challenge_completion',
      referenceKey: 'challenge:test-1',
      description: 'First award',
    });
    const second = await awardXpIdempotent({
      userId: user.id,
      amount: 50,
      sourceType: 'challenge_completion',
      referenceKey: 'challenge:test-1',
      description: 'Duplicate attempt',
    });

    expect(first).toBe(50);
    expect(second).toBe(0);
  });

  it('blocks locked missions and unlocks Mission 2 + awards AI Explorer badge after Mission 1 completion', async () => {
    const { user } = await registerUser({
      email: 'proguser@test.edu',
      password: 'Password123!',
      displayName: 'Progress Tester',
    });

    // Attempting Mission 2 challenge while Mission 2 is locked must fail
    await expect(
      submitChallengeAttempt({
        userId: user.id,
        challengeSlug: 'm2-diagnose-missing-component',
        input: { selectedOptionId: 'c', hintsUsed: 0 },
      })
    ).rejects.toThrow('Complete the previous mission');

    // Complete all Mission 1 challenges
    const m1 = (await Mission.findOne({ order: 1 }))!;
    const m1Challenges = await Challenge.find({ missionId: m1._id }).sort({ order: 1 });
    for (const ch of m1Challenges) {
      await recordChallengeCompletion({
        userId: user.id,
        missionId: String(m1._id),
        challengeId: String(ch._id),
        challengeTitle: ch.title,
        score: 90,
        baseXp: ch.xpReward,
        bonusXp: ch.bonusXp,
        hintsUsed: 0,
      });
    }

    const progress = (await UserProgress.findOne({ userId: user.id }))!;
    const m2Entry = progress.missions.find((m) => m.missionOrder === 2)!;
    expect(m2Entry.status).toBe('available');
    expect(progress.missionsCompleted).toBe(1);

    const badge = await UserBadge.findOne({ userId: user.id, badgeSlug: 'ai-explorer' });
    expect(badge).not.toBeNull();
  });

  it('issues a Certificate when all 4 missions are completed', async () => {
    const { user } = await registerUser({
      email: 'grad@test.edu',
      password: 'Password123!',
      displayName: 'Graduate Trainee',
    });

    const missions = await Mission.find().sort({ order: 1 });
    for (const mission of missions) {
      const challenges = await Challenge.find({ missionId: mission._id }).sort({ order: 1 });
      for (const ch of challenges) {
        await recordChallengeCompletion({
          userId: user.id,
          missionId: String(mission._id),
          challengeId: String(ch._id),
          challengeTitle: ch.title,
          score: 95,
          baseXp: ch.xpReward,
          bonusXp: ch.bonusXp,
          hintsUsed: 0,
        });
      }
    }

    const cert = await Certificate.findOne({ userId: user.id });
    expect(cert).not.toBeNull();
    expect(cert?.learnerDisplayName).toBe('Graduate Trainee');
    expect(cert?.certificateId).toMatch(/^PQ-/);
  });
});
