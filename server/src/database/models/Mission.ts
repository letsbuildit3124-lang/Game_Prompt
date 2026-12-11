import mongoose, { Document, Schema } from 'mongoose';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery';

export interface IMission extends Document {
  slug: string;
  order: number;
  weekLabel: string;
  title: string;
  subtitle: string;
  storyContext: string;
  conceptExplanation: string;
  learningObjectives: string[];
  estimatedMinutes: number;
  difficulty: DifficultyLevel;
  xpReward: number;
  badgeSlug: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const missionSchema = new Schema<IMission>(
  {
    slug: { type: String, required: true, unique: true, index: true },
    order: { type: Number, required: true, unique: true, index: true },
    weekLabel: { type: String, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, required: true },
    storyContext: { type: String, required: true },
    conceptExplanation: { type: String, required: true },
    learningObjectives: [{ type: String, required: true }],
    estimatedMinutes: { type: Number, required: true, min: 1 },
    difficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Mastery'],
      required: true,
    },
    xpReward: { type: Number, required: true, min: 0 },
    badgeSlug: { type: String, required: true },
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Mission = mongoose.model<IMission>('Mission', missionSchema);
