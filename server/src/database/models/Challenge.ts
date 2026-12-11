import mongoose, { Document, Schema, Types } from 'mongoose';

export type ChallengeType = 'multiple_choice' | 'matching' | 'prompt_writing' | 'prompt_simulation';
export type GameplayMode =
  | 'system_repair'
  | 'assembly_puzzle'
  | 'prompt_detective'
  | 'prompt_simulator'
  | 'decision_scenario'
  | 'concept_calibration';

export interface IDiagnosticReport {
  brokenModule: string;
  symptom: string;
  weakPrompt: string;
  weakResponse: string;
  systemError: string;
}

export interface IAssemblyBlock {
  id: string;
  category: 'Role' | 'Context' | 'Instruction' | 'Audience' | 'Constraints' | 'Output Format';
  label: string;
  snippet: string;
  isDistractor?: boolean;
}

export interface IDetectiveClue {
  id: string;
  claimText: string;
  isUnsupported: boolean;
  evidenceNote: string;
}

export interface IDecisionBranch {
  id: string;
  actionLabel: string;
  outcomeType: 'optimal' | 'partial' | 'problem';
  consequence: string;
  repairNeeded?: string;
}

export interface IRubricCriterion {
  name: string;
  maxScore: number;
  description: string;
  required: boolean;
}

export interface IChallengeOption {
  id: string;
  text: string;
  isCorrect?: boolean;
  explanation?: string;
}

export interface IMatchPair {
  id: string;
  term: string;
  definition: string;
}

export interface IChallenge extends Document {
  missionId: Types.ObjectId;
  slug: string;
  order: number;
  title: string;
  type: ChallengeType;
  gameplayMode?: GameplayMode;
  diagnosticReport?: IDiagnosticReport;
  assemblyBlocks?: IAssemblyBlock[];
  detectiveClues?: IDetectiveClue[];
  decisionBranches?: IDecisionBranch[];
  instructions: string;
  scenario: string;
  starterPrompt?: string;
  expectedOutcome: string;
  hints: string[];
  xpReward: number;
  bonusXp: number;
  passingScore: number;
  maxAttempts?: number;
  simulationEnabled: boolean;
  rubricVersion: string;
  rubricCriteria: IRubricCriterion[];
  outputRubric?: string;
  options?: IChallengeOption[];
  matchPairs?: IMatchPair[];
  sampleWeakOutput?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const rubricCriterionSchema = new Schema<IRubricCriterion>(
  {
    name: { type: String, required: true },
    maxScore: { type: Number, required: true, min: 1 },
    description: { type: String, required: true },
    required: { type: Boolean, default: true },
  },
  { _id: false }
);

const optionSchema = new Schema<IChallengeOption>(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    isCorrect: { type: Boolean, default: false },
    explanation: { type: String },
  },
  { _id: false }
);

const matchPairSchema = new Schema<IMatchPair>(
  {
    id: { type: String, required: true },
    term: { type: String, required: true },
    definition: { type: String, required: true },
  },
  { _id: false }
);

const challengeSchema = new Schema<IChallenge>(
  {
    missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    order: { type: Number, required: true },
    title: { type: String, required: true },
    type: {
      type: String,
      enum: ['multiple_choice', 'matching', 'prompt_writing', 'prompt_simulation'],
      required: true,
    },
    gameplayMode: {
      type: String,
      enum: [
        'system_repair',
        'assembly_puzzle',
        'prompt_detective',
        'prompt_simulator',
        'decision_scenario',
        'concept_calibration',
      ],
    },
    diagnosticReport: {
      type: new Schema(
        {
          brokenModule: String,
          symptom: String,
          weakPrompt: String,
          weakResponse: String,
          systemError: String,
        },
        { _id: false }
      ),
    },
    assemblyBlocks: {
      type: [
        new Schema(
          {
            id: String,
            category: String,
            label: String,
            snippet: String,
            isDistractor: { type: Boolean, default: false },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    detectiveClues: {
      type: [
        new Schema(
          {
            id: String,
            claimText: String,
            isUnsupported: Boolean,
            evidenceNote: String,
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    decisionBranches: {
      type: [
        new Schema(
          {
            id: String,
            actionLabel: String,
            outcomeType: String,
            consequence: String,
            repairNeeded: String,
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    instructions: { type: String, required: true },
    scenario: { type: String, required: true },
    starterPrompt: { type: String },
    expectedOutcome: { type: String, required: true },
    hints: [{ type: String }],
    xpReward: { type: Number, required: true, min: 0 },
    bonusXp: { type: Number, default: 20, min: 0 },
    passingScore: { type: Number, default: 70, min: 1, max: 100 },
    maxAttempts: { type: Number },
    simulationEnabled: { type: Boolean, default: false },
    rubricVersion: { type: String, default: 'v1.0' },
    rubricCriteria: { type: [rubricCriterionSchema], default: [] },
    outputRubric: { type: String },
    options: { type: [optionSchema], default: [] },
    matchPairs: { type: [matchPairSchema], default: [] },
    sampleWeakOutput: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

challengeSchema.index({ missionId: 1, order: 1 }, { unique: true });

export const Challenge = mongoose.model<IChallenge>('Challenge', challengeSchema);
