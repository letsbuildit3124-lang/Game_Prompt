import { z } from 'zod';
import {
  Challenge,
  ChallengeAttempt,
  EvaluationResult,
  Mission,
  UserProgress,
} from '../../database/models/index.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../utils/errors.js';
import { initializeUserProgress } from '../auth/auth.service.js';
import { evaluatePrompt } from '../evaluations/promptEvaluator.service.js';
import { simulateAndEvaluateOutput } from '../evaluations/promptSimulator.service.js';
import { recordChallengeCompletion } from '../progress/progress.service.js';

export const submitChallengeSchema = z.object({
  submittedPrompt: z.string().max(4500).optional(),
  selectedOptionId: z.string().max(50).optional(),
  submittedMatches: z.record(z.string(), z.string()).optional(),
  hintsUsed: z.number().int().min(0).max(10).default(0),
  idempotencyKey: z.string().max(120).optional(),
});

export type SubmitChallengeInput = z.infer<typeof submitChallengeSchema>;

export async function submitChallengeAttempt(params: {
  userId: string;
  challengeSlug: string;
  input: SubmitChallengeInput;
}) {
  const { userId, challengeSlug, input } = params;

  const challenge = await Challenge.findOne({ slug: challengeSlug, isActive: true });
  if (!challenge) {
    throw new NotFoundError('Challenge not found');
  }

  const mission = await Mission.findById(challenge.missionId);
  if (!mission) {
    throw new NotFoundError('Parent mission not found');
  }

  await initializeUserProgress(userId);
  const progress = await UserProgress.findOne({ userId });
  const missionProgress = progress?.missions.find(
    (m) => String(m.missionId) === String(mission._id)
  );

  if (missionProgress && missionProgress.status === 'locked') {
    throw new ForbiddenError('Complete the previous mission to unlock this challenge.');
  }

  // Idempotency check to prevent duplicate submissions / double-clicks
  if (input.idempotencyKey) {
    const existingAttempt = await ChallengeAttempt.findOne({
      userId,
      challengeId: challenge._id,
      idempotencyKey: input.idempotencyKey,
    })
      .populate('evaluationResultId')
      .lean();

    if (existingAttempt) {
      return {
        attempt: existingAttempt,
        evaluation: existingAttempt.evaluationResultId,
        progression: { xpAwarded: 0, missionCompletedNow: false, deduplicated: true },
      };
    }
  }

  // Check maxAttempts if configured
  if (challenge.maxAttempts) {
    const count = await ChallengeAttempt.countDocuments({
      userId,
      challengeId: challenge._id,
    });
    if (count >= challenge.maxAttempts) {
      throw new BadRequestError('Maximum attempts reached for this challenge.');
    }
  }

  // Dispatch by challenge type
  if (challenge.type === 'multiple_choice') {
    if (!input.selectedOptionId) {
      throw new BadRequestError('Please select an answer option.');
    }
    const chosen = challenge.options?.find((o) => o.id === input.selectedOptionId);
    if (!chosen) {
      throw new BadRequestError('Invalid option selected.');
    }

    const isCorrect = Boolean(chosen.isCorrect);
    const branch = challenge.decisionBranches?.find((b) => b.id === input.selectedOptionId);
    const isPartial = branch?.outcomeType === 'partial';
    const score = isCorrect ? 100 : isPartial ? 55 : 0;
    const status = isCorrect ? 'passed' : 'needs_improvement';

    const feedbackMessage =
      branch?.consequence ||
      chosen.explanation ||
      (isCorrect
        ? 'Great job! You identified the right action.'
        : 'Not quite. Inspect the system diagnostic and try another approach.');

    const evalDoc = await EvaluationResult.create({
      userId,
      challengeId: challenge._id,
      rubricVersion: challenge.rubricVersion,
      evaluationSource: 'rule_based',
      score,
      verdict: isCorrect ? 'EXCELLENT' : 'NEEDS_WORK',
      criteria: [
        {
          name: branch ? 'Decision & System Impact' : 'Concept Understanding',
          score,
          maxScore: 100,
          feedback: feedbackMessage,
        },
      ],
      strengths: isCorrect
        ? ['Accurate diagnostic and system decision']
        : isPartial
          ? ['Partially effective approach, though system output can be improved']
          : [],
      improvements: isCorrect
        ? []
        : [branch?.repairNeeded || 'Review the system diagnostic and choose a stronger action.'],
      feedback: feedbackMessage,
    });

    const progression = isCorrect
      ? await recordChallengeCompletion({
          userId,
          missionId: String(mission._id),
          challengeId: String(challenge._id),
          challengeTitle: challenge.title,
          score,
          baseXp: challenge.xpReward,
          bonusXp: challenge.bonusXp,
          hintsUsed: input.hintsUsed,
        })
      : { xpAwarded: 0, missionCompletedNow: false };

    const attempt = await ChallengeAttempt.create({
      userId,
      missionId: mission._id,
      challengeId: challenge._id,
      selectedOptionId: input.selectedOptionId,
      evaluationResultId: evalDoc._id,
      score,
      status,
      hintsUsed: input.hintsUsed,
      xpEarned: progression.xpAwarded,
      rubricVersion: challenge.rubricVersion,
      idempotencyKey: input.idempotencyKey,
    });

    return { attempt, evaluation: evalDoc, progression };
  }

  if (challenge.type === 'matching') {
    const pairs = challenge.matchPairs ?? [];
    if (!input.submittedMatches || Object.keys(input.submittedMatches).length === 0) {
      throw new BadRequestError('Please match all concepts before submitting.');
    }

    let correctCount = 0;
    const criteria = pairs.map((pair) => {
      const userChoice = input.submittedMatches?.[pair.id];
      const matched = userChoice === pair.id;
      if (matched) correctCount += 1;
      return {
        name: pair.term,
        score: matched ? 25 : 0,
        maxScore: 25,
        feedback: matched
          ? 'Correctly matched!'
          : `Review the definition of ${pair.term}.`,
      };
    });

    const score = pairs.length > 0 ? Math.round((correctCount / pairs.length) * 100) : 0;
    const passed = score >= challenge.passingScore;
    const status = passed ? 'passed' : 'needs_improvement';

    const evalDoc = await EvaluationResult.create({
      userId,
      challengeId: challenge._id,
      rubricVersion: challenge.rubricVersion,
      evaluationSource: 'rule_based',
      score,
      verdict: score === 100 ? 'EXCELLENT' : passed ? 'GOOD' : 'NEEDS_WORK',
      criteria,
      strengths:
        correctCount > 0 ? [`Correctly matched ${correctCount} of ${pairs.length} concepts`] : [],
      improvements:
        correctCount < pairs.length
          ? ['Review the mismatched terms and try again.']
          : [],
      feedback: passed
        ? `Well done! You matched ${correctCount}/${pairs.length} AI concepts accurately.`
        : `You matched ${correctCount}/${pairs.length} concepts. Review the highlighted terms and retry.`,
    });

    const progression = passed
      ? await recordChallengeCompletion({
          userId,
          missionId: String(mission._id),
          challengeId: String(challenge._id),
          challengeTitle: challenge.title,
          score,
          baseXp: challenge.xpReward,
          bonusXp: challenge.bonusXp,
          hintsUsed: input.hintsUsed,
        })
      : { xpAwarded: 0, missionCompletedNow: false };

    const attempt = await ChallengeAttempt.create({
      userId,
      missionId: mission._id,
      challengeId: challenge._id,
      submittedMatches: input.submittedMatches,
      evaluationResultId: evalDoc._id,
      score,
      status,
      hintsUsed: input.hintsUsed,
      xpEarned: progression.xpAwarded,
      rubricVersion: challenge.rubricVersion,
      idempotencyKey: input.idempotencyKey,
    });

    return { attempt, evaluation: evalDoc, progression };
  }

  // Prompt Writing & Prompt Simulation challenges
  const submittedPrompt = input.submittedPrompt ?? '';

  const evalResult = await evaluatePrompt({
    userId,
    mission,
    challenge,
    submittedPrompt,
  });

  let simulatedOutput: string | undefined;
  let outputEvaluation = undefined;
  let modelUsed = evalResult.geminiModel;

  // Run Gemini Prompt Simulator if enabled AND prompt passed Layer 1 rule validation
  if (
    challenge.type === 'prompt_simulation' &&
    challenge.simulationEnabled &&
    evalResult.evaluationSource !== 'rule_based'
  ) {
    const sim = await simulateAndEvaluateOutput({
      userId,
      challenge,
      submittedPrompt,
    });
    simulatedOutput = sim.simulatedOutput;
    outputEvaluation = sim.outputEvaluation;
    modelUsed = modelUsed || sim.modelName;
  }

  const passed = evalResult.score >= challenge.passingScore;
  const status = passed ? 'passed' : evalResult.score >= 40 ? 'needs_improvement' : 'failed';

  const evalDoc = await EvaluationResult.create({
    userId,
    challengeId: challenge._id,
    rubricVersion: challenge.rubricVersion,
    geminiModel: modelUsed,
    evaluationSource: evalResult.evaluationSource,
    score: evalResult.score,
    verdict: evalResult.verdict,
    criteria: evalResult.criteria,
    strengths: evalResult.strengths,
    improvements: evalResult.improvements,
    feedback: evalResult.feedback,
    suggestedImprovement: evalResult.suggestedImprovement,
    simulatedOutput,
    outputEvaluation,
  });

  const progression = passed
    ? await recordChallengeCompletion({
        userId,
        missionId: String(mission._id),
        challengeId: String(challenge._id),
        challengeTitle: challenge.title,
        score: evalResult.score,
        baseXp: challenge.xpReward,
        bonusXp: challenge.bonusXp,
        hintsUsed: input.hintsUsed,
      })
    : { xpAwarded: 0, missionCompletedNow: false };

  const attempt = await ChallengeAttempt.create({
    userId,
    missionId: mission._id,
    challengeId: challenge._id,
    submittedPrompt,
    evaluationResultId: evalDoc._id,
    score: evalResult.score,
    status,
    hintsUsed: input.hintsUsed,
    xpEarned: progression.xpAwarded,
    rubricVersion: challenge.rubricVersion,
    geminiModel: modelUsed,
    idempotencyKey: input.idempotencyKey,
  });

  return { attempt, evaluation: evalDoc, progression };
}
