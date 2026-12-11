import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ICertificate extends Document {
  certificateId: string;
  userId: Types.ObjectId;
  learnerDisplayName: string;
  courseTitle: string;
  achievementTitle: string;
  totalXpAtIssue: number;
  issuedAt: Date;
}

const certificateSchema = new Schema<ICertificate>(
  {
    certificateId: { type: String, required: true, unique: true, index: true },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    learnerDisplayName: { type: String, required: true },
    courseTitle: {
      type: String,
      default: 'PROMPT QUEST – The AI Rescue Mission',
    },
    achievementTitle: {
      type: String,
      default: 'Certified Prompt Engineer',
    },
    totalXpAtIssue: { type: Number, required: true },
    issuedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const Certificate = mongoose.model<ICertificate>('Certificate', certificateSchema);
