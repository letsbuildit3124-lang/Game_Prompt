import mongoose, { Document, Schema, Types } from 'mongoose';

export type MissionStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface IMissionProgressEntry {
  missionId: Types.ObjectId;
  missionOrder: number;
  status: MissionStatus;
  completedChallengeIds: Types.ObjectId[];
  bestScores: Map<string, number>;
  startedAt?: Date;
  completedAt?: Date;
}

export interface IActivityLog {
  type: 'challenge_completed' | 'mission_completed' | 'badge_earned' | 'certificate_issued';
  title: string;
  xpDelta: number;
  timestamp: Date;
}

export interface IGameState {
  currentSector: number;
  playerPosition: { x: number; y: number };
  inventory: string[];
  completedObjectives: string[];
  soundEnabled: boolean;
}

export interface IUserProgress extends Document {
  userId: Types.ObjectId;
  totalXp: number;
  level: number;
  missionsCompleted: number;
  currentMissionOrder: number;
  missions: IMissionProgressEntry[];
  recentActivity: IActivityLog[];
  gameState: IGameState;
  createdAt: Date;
  updatedAt: Date;
}

const missionProgressSchema = new Schema<IMissionProgressEntry>(
  {
    missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
    missionOrder: { type: Number, required: true },
    status: {
      type: String,
      enum: ['locked', 'available', 'in_progress', 'completed'],
      default: 'locked',
    },
    completedChallengeIds: [{ type: Schema.Types.ObjectId, ref: 'Challenge' }],
    bestScores: {
      type: Map,
      of: Number,
      default: () => new Map(),
    },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { _id: false }
);

const activityLogSchema = new Schema<IActivityLog>(
  {
    type: {
      type: String,
      enum: ['challenge_completed', 'mission_completed', 'badge_earned', 'certificate_issued'],
      required: true,
    },
    title: { type: String, required: true },
    xpDelta: { type: Number, default: 0 },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userProgressSchema = new Schema<IUserProgress>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    totalXp: { type: Number, default: 0, min: 0, index: true },
    level: { type: Number, default: 1, min: 1 },
    missionsCompleted: { type: Number, default: 0, min: 0 },
    currentMissionOrder: { type: Number, default: 1, min: 1 },
    missions: [missionProgressSchema],
    recentActivity: {
      type: [activityLogSchema],
      default: [],
    },
    gameState: {
      type: new Schema<IGameState>(
        {
          currentSector: { type: Number, default: 1, min: 1, max: 4 },
          playerPosition: {
            x: { type: Number, default: 160 },
            y: { type: Number, default: 300 },
          },
          inventory: { type: [String], default: [] },
          completedObjectives: { type: [String], default: [] },
          soundEnabled: { type: Boolean, default: true },
        },
        { _id: false }
      ),
      default: () => ({
        currentSector: 1,
        playerPosition: { x: 160, y: 300 },
        inventory: [],
        completedObjectives: [],
        soundEnabled: true,
      }),
    },
  },
  { timestamps: true }
);

export const UserProgress = mongoose.model<IUserProgress>('UserProgress', userProgressSchema);
