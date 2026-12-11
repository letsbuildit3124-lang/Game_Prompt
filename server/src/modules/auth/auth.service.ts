import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { User, UserProgress, Mission } from '../../database/models/index.js';
import { ConflictError, UnauthorizedError } from '../../utils/errors.js';
import { LoginInput, RegisterInput } from './auth.validator.js';

export interface SafeUser {
  id: string;
  email: string;
  displayName: string;
  role: 'learner' | 'admin';
  createdAt: Date;
}

function signToken(userId: string, role: 'learner' | 'admin'): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };
  return jwt.sign({ sub: userId, role }, env.JWT_SECRET, options);
}

export async function initializeUserProgress(userId: string): Promise<void> {
  const existing = await UserProgress.findOne({ userId });
  if (existing) return;

  const missions = await Mission.find({ isPublished: true }).sort({ order: 1 }).lean();

  await UserProgress.create({
    userId,
    totalXp: 0,
    level: 1,
    missionsCompleted: 0,
    currentMissionOrder: 1,
    missions: missions.map((m) => ({
      missionId: m._id,
      missionOrder: m.order,
      status: m.order === 1 ? 'available' : 'locked',
      completedChallengeIds: [],
      bestScores: new Map(),
    })),
    recentActivity: [],
  });
}

export async function registerUser(
  input: RegisterInput
): Promise<{ user: SafeUser; token: string }> {
  const normalizedEmail = input.email.toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new ConflictError('An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const created = await User.create({
    email: normalizedEmail,
    passwordHash,
    displayName: input.displayName,
    role: 'learner',
  });

  await initializeUserProgress(String(created._id));

  const token = signToken(String(created._id), created.role);

  return {
    user: {
      id: String(created._id),
      email: created.email,
      displayName: created.displayName,
      role: created.role,
      createdAt: created.createdAt,
    },
    token,
  };
}

export async function loginUser(input: LoginInput): Promise<{ user: SafeUser; token: string }> {
  const normalizedEmail = input.email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.isActive) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  user.lastActiveAt = new Date();
  await user.save();

  await initializeUserProgress(String(user._id));

  const token = signToken(String(user._id), user.role);

  return {
    user: {
      id: String(user._id),
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      createdAt: user.createdAt,
    },
    token,
  };
}

export async function getUserProfile(userId: string): Promise<SafeUser> {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new UnauthorizedError('User not found');
  }
  return {
    id: String(user._id),
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  };
}
