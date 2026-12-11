import mongoose, { Document, Schema } from 'mongoose';

export interface IGeminiRequestCache extends Document {
  cacheKey: string;
  challengeId: string;
  rubricVersion: string;
  modelName: string;
  payload: Record<string, unknown>;
  hitCount: number;
  expiresAt: Date;
  createdAt: Date;
}

const geminiRequestCacheSchema = new Schema<IGeminiRequestCache>(
  {
    cacheKey: { type: String, required: true, unique: true, index: true },
    challengeId: { type: String, required: true, index: true },
    rubricVersion: { type: String, required: true, index: true },
    modelName: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, required: true },
    hitCount: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const GeminiRequestCache = mongoose.model<IGeminiRequestCache>(
  'GeminiRequestCache',
  geminiRequestCacheSchema
);
