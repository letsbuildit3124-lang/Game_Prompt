import mongoose, { Document, Schema, Types } from 'mongoose';

export type AttemptStatus = 'passed' | 'needs_improvement' | 'failed';

export interface IChallengeAttempt extends Document {
  userId: Types.ObjectId;
  missionId: Types.ObjectId;
  challengeId: Types.ObjectId;
  submittedPrompt?: string;
  selectedOptionId?: string;
  submittedMatches?: Record<string, string>;
  evaluationResultId?: Types.ObjectId;
  score: number;
  status: AttemptStatus;
  hintsUsed: number;
  xpEarned: number;
  rubricVersion: string;
  geminiModel?: string;
  idempotencyKey?: string;
  createdAt: Date;
  updatedAt: Date;
}

const challengeAttemptSchema = new Schema<IChallengeAttempt>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true, index: true },
    challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', required: true, index: true },
    submittedPrompt: { type: String, maxlength: 4000 },
    selectedOptionId: { type: String },
    submittedMatches: { type: Map, of: String },
    evaluationResultId: { type: Schema.Types.ObjectId, ref: 'EvaluationResult' },
    score: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['passed', 'needs_improvement', 'failed'],
      required: true,
    },
    hintsUsed: { type: Number, default: 0, min: 0 },
    xpEarned: { type: Number, default: 0, min: 0 },
    rubricVersion: { type: String, required: true },
    geminiModel: { type: String },
    idempotencyKey: { type: String, index: true },
  },
  { timestamps: true }
);

challengeAttemptSchema.index({ userId: 1, challengeId: 1, createdAt: -1 });
challengeAttemptSchema.index({ userId: 1, idempotencyKey: 1 }, { sparse: true });

export const ChallengeAttempt = mongoose.model<IChallengeAttempt>(
  'ChallengeAttempt',
  challengeAttemptSchema
);
