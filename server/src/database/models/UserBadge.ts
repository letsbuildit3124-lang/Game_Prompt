import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IUserBadge extends Document {
  userId: Types.ObjectId;
  badgeId: Types.ObjectId;
  badgeSlug: string;
  awardedAt: Date;
}

const userBadgeSchema = new Schema<IUserBadge>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    badgeId: { type: Schema.Types.ObjectId, ref: 'Badge', required: true },
    badgeSlug: { type: String, required: true },
    awardedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userBadgeSchema.index({ userId: 1, badgeSlug: 1 }, { unique: true });

export const UserBadge = mongoose.model<IUserBadge>('UserBadge', userBadgeSchema);
