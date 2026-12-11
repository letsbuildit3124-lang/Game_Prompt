import mongoose, { Document, Schema, Types } from 'mongoose';

export type XPSourceType =
  | 'challenge_completion'
  | 'challenge_excellence_bonus'
  | 'mission_completion'
  | 'admin_adjustment';

export interface IXPTransaction extends Document {
  userId: Types.ObjectId;
  amount: number;
  sourceType: XPSourceType;
  referenceKey: string;
  description: string;
  createdAt: Date;
}

const xpTransactionSchema = new Schema<IXPTransaction>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    amount: { type: Number, required: true },
    sourceType: {
      type: String,
      enum: [
        'challenge_completion',
        'challenge_excellence_bonus',
        'mission_completion',
        'admin_adjustment',
      ],
      required: true,
    },
    // Unique per user + referenceKey to guarantee idempotent XP awards (no duplicates)
    referenceKey: { type: String, required: true },
    description: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

xpTransactionSchema.index({ userId: 1, referenceKey: 1 }, { unique: true });

export const XPTransaction = mongoose.model<IXPTransaction>('XPTransaction', xpTransactionSchema);
