export type UserRole = 'learner' | 'admin';

export interface User {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: string;
}

export type MissionStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface ChallengeSummary {
  _id: string;
  slug: string;
  order: number;
  title: string;
  type: 'multiple_choice' | 'matching' | 'prompt_writing' | 'prompt_simulation';
  xpReward: number;
  completed: boolean;
}

export interface Mission {
  _id: string;
  slug: string;
  order: number;
  weekLabel: string;
  title: string;
  subtitle: string;
  storyContext: string;
  conceptExplanation: string;
  learningObjectives: string[];
  estimatedMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced' | 'Mastery';
  xpReward: number;
  badgeSlug: string;
  status: MissionStatus;
  completedChallengesCount: number;
  totalChallengesCount: number;
  challenges: ChallengeSummary[];
}

export interface RubricCriterion {
  name: string;
  maxScore: number;
  description: string;
  required: boolean;
}

export type GameplayMode =
  | 'system_repair'
  | 'assembly_puzzle'
  | 'prompt_detective'
  | 'prompt_simulator'
  | 'decision_scenario'
  | 'concept_calibration';

export interface DiagnosticReport {
  brokenModule: string;
  symptom: string;
  weakPrompt: string;
  weakResponse: string;
  systemError: string;
}

export interface AssemblyBlock {
  id: string;
  category: 'Role' | 'Context' | 'Instruction' | 'Audience' | 'Constraints' | 'Output Format';
  label: string;
  snippet: string;
}

export interface DetectiveClue {
  id: string;
  claimText: string;
}

export interface DecisionBranch {
  id: string;
  actionLabel: string;
}

export interface ChallengeDetail {
  _id: string;
  slug: string;
  order: number;
  title: string;
  type: 'multiple_choice' | 'matching' | 'prompt_writing' | 'prompt_simulation';
  gameplayMode?: GameplayMode;
  diagnosticReport?: DiagnosticReport;
  assemblyBlocks?: AssemblyBlock[];
  detectiveClues?: DetectiveClue[];
  decisionBranches?: DecisionBranch[];
  instructions: string;
  scenario: string;
  starterPrompt?: string;
  hints: string[];
  xpReward: number;
  bonusXp: number;
  passingScore: number;
  maxAttempts?: number;
  simulationEnabled: boolean;
  rubricVersion: string;
  rubricCriteria: RubricCriterion[];
  options?: { id: string; text: string }[];
  matchPairs?: { id: string; term: string; definition: string }[];
}

export interface EvaluationResult {
  _id: string;
  score: number;
  verdict: 'EXCELLENT' | 'GOOD' | 'NEEDS_WORK' | 'INSUFFICIENT';
  evaluationSource: 'rule_based' | 'gemini' | 'mock_gemini' | 'cache';
  geminiModel?: string;
  criteria: {
    name: string;
    score: number;
    maxScore: number;
    feedback: string;
  }[];
  strengths: string[];
  improvements: string[];
  feedback: string;
  suggestedImprovement?: string;
  simulatedOutput?: string;
  outputEvaluation?: {
    score: number;
    meetsRequirements: boolean;
    accuracyNotes: string;
    improvements: string[];
  };
}

export interface ChallengeAttempt {
  _id: string;
  submittedPrompt?: string;
  score: number;
  status: 'passed' | 'needs_improvement' | 'failed';
  xpEarned: number;
  createdAt: string;
  evaluationResultId?: EvaluationResult;
}

export interface Badge {
  _id: string;
  slug: string;
  name: string;
  description: string;
  missionOrder: number;
  iconKey: string;
  earned: boolean;
  awardedAt: string | null;
}

export interface ProgressOverview {
  totalXp: number;
  level: number;
  missionsCompleted: number;
  currentMissionOrder: number;
  completedChallengesCount: number;
  totalChallengesCount: number;
  overallProgressPercent: number;
  recentActivity: {
    type: string;
    title: string;
    xpDelta: number;
    timestamp: string;
  }[];
}

export interface Certificate {
  certificateId: string;
  learnerDisplayName: string;
  courseTitle: string;
  achievementTitle: string;
  totalXpAtIssue: number;
  issuedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  displayName: string;
  totalXp: number;
  level: number;
  missionsCompleted: number;
  isCurrentUser: boolean;
}
