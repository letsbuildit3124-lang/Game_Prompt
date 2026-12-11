import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGeminiUsage extends Document {
  userId?: Types.ObjectId;
  challengeId?: Types.ObjectId;
  modelName: string;
  operation: 'evaluate_prompt' | 'simulate_and_evaluate';
  status: 'success' | 'cache_hit' | 'rate_limited' | 'error' | 'circuit_open' | 'mock';
  httpStatus?: number;
  estimatedInputTokens: number;
  actualInputTokens?: number;
  actualOutputTokens?: number;
  latencyMs: number;
  errorCode?: string;
  createdAt: Date;
}

const geminiUsageSchema = new Schema<IGeminiUsage>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', index: true },
    modelName: { type: String, required: true, index: true },
    operation: {
      type: String,
      enum: ['evaluate_prompt', 'simulate_and_evaluate'],
      required: true,
    },
    status: {
      type: String,
      enum: ['success', 'cache_hit', 'rate_limited', 'error', 'circuit_open', 'mock'],
      required: true,
      index: true,
    },
    httpStatus: { type: Number },
    estimatedInputTokens: { type: Number, default: 0 },
    actualInputTokens: { type: Number },
    actualOutputTokens: { type: Number },
    latencyMs: { type: Number, default: 0 },
    errorCode: { type: String },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

geminiUsageSchema.index({ createdAt: -1 });

export const GeminiUsage = mongoose.model<IGeminiUsage>('GeminiUsage', geminiUsageSchema);
