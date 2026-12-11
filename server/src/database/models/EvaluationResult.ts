import mongoose, { Document, Schema, Types } from 'mongoose';

export type VerdictType = 'EXCELLENT' | 'GOOD' | 'NEEDS_WORK' | 'INSUFFICIENT';

export interface ICriterionScore {
  name: string;
  score: number;
  maxScore: number;
  feedback: string;
}

export interface IOutputEvaluation {
  score: number;
  meetsRequirements: boolean;
  accuracyNotes: string;
  improvements: string[];
}

export interface IEvaluationResult extends Document {
  userId: Types.ObjectId;
  challengeId: Types.ObjectId;
  rubricVersion: string;
  geminiModel?: string;
  evaluationSource: 'rule_based' | 'gemini' | 'mock_gemini' | 'cache';
  score: number;
  verdict: VerdictType;
  criteria: ICriterionScore[];
  strengths: string[];
  improvements: string[];
  feedback: string;
  suggestedImprovement?: string;
  simulatedOutput?: string;
  outputEvaluation?: IOutputEvaluation;
  createdAt: Date;
  updatedAt: Date;
}

const criterionScoreSchema = new Schema<ICriterionScore>(
  {
    name: { type: String, required: true },
    score: { type: Number, required: true, min: 0 },
    maxScore: { type: Number, required: true, min: 1 },
    feedback: { type: String, required: true },
  },
  { _id: false }
);

const outputEvaluationSchema = new Schema<IOutputEvaluation>(
  {
    score: { type: Number, required: true, min: 0, max: 100 },
    meetsRequirements: { type: Boolean, required: true },
    accuracyNotes: { type: String, required: true },
    improvements: [{ type: String }],
  },
  { _id: false }
);

const evaluationResultSchema = new Schema<IEvaluationResult>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    challengeId: { type: Schema.Types.ObjectId, ref: 'Challenge', required: true, index: true },
    rubricVersion: { type: String, required: true },
    geminiModel: { type: String },
    evaluationSource: {
      type: String,
      enum: ['rule_based', 'gemini', 'mock_gemini', 'cache'],
      required: true,
    },
    score: { type: Number, required: true, min: 0, max: 100 },
    verdict: {
      type: String,
      enum: ['EXCELLENT', 'GOOD', 'NEEDS_WORK', 'INSUFFICIENT'],
      required: true,
    },
    criteria: { type: [criterionScoreSchema], default: [] },
    strengths: [{ type: String }],
    improvements: [{ type: String }],
    feedback: { type: String, required: true },
    suggestedImprovement: { type: String },
    simulatedOutput: { type: String },
    outputEvaluation: { type: outputEvaluationSchema },
  },
  { timestamps: true }
);

export const EvaluationResult = mongoose.model<IEvaluationResult>(
  'EvaluationResult',
  evaluationResultSchema
);
