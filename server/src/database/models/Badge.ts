import mongoose, { Document, Schema } from 'mongoose';

export interface IBadge extends Document {
  slug: string;
  name: string;
  description: string;
  missionOrder: number;
  iconKey: string;
  createdAt: Date;
  updatedAt: Date;
}

const badgeSchema = new Schema<IBadge>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, required: true },
    missionOrder: { type: Number, required: true, unique: true },
    iconKey: { type: String, required: true },
  },
  { timestamps: true }
);

export const Badge = mongoose.model<IBadge>('Badge', badgeSchema);
