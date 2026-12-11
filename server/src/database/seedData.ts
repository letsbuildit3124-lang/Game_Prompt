import {
  Badge,
  Challenge,
  Mission,
  User,
} from './models/index.js';
import bcrypt from 'bcryptjs';
import { initializeUserProgress } from '../modules/auth/auth.service.js';
import { logger } from '../utils/logger.js';

export const BADGE_SEEDS = [
  {
    slug: 'ai-explorer',
    name: 'AI Explorer',
    description: 'Restored AIVA’s foundational understanding of AI, LLMs, and clear prompting.',
    missionOrder: 1,
    iconKey: 'compass',
  },
  {
    slug: 'prompt-architect',
    name: 'Prompt Architect',
    description: 'Mastered the six core building blocks of structured, effective prompts.',
    missionOrder: 2,
    iconKey: 'layers',
  },
  {
    slug: 'prompt-strategist',
    name: 'Prompt Strategist',
    description: 'Applied zero-shot, few-shot, role-based, and structured prompting techniques.',
    missionOrder: 3,
    iconKey: 'target',
  },
  {
    slug: 'certified-prompt-engineer',
    name: 'Certified Prompt Engineer',
    description: 'Evaluated AI outputs for accuracy, hallucinations, and responsible human oversight.',
    missionOrder: 4,
    iconKey: 'shield-check',
  },
];

export const MISSION_SEEDS = [
  {
    slug: 'decode-the-ai',
    order: 1,
    weekLabel: 'Week 1 – Fundamentals of AI and Prompt Engineering',
    title: 'Decode the AI',
    subtitle: 'Restore AIVA’s foundational understanding of AI and clear instructions',
    storyContext:
      'AIVA’s basic understanding module has malfunctioned. Users are sending vague one-line requests, causing AIVA to guess wildly. As a Prompt Engineer Trainee, your first mission is to recalibrate AIVA’s core comprehension.',
    conceptExplanation:
      'Artificial Intelligence systems—especially Large Language Models (LLMs)—generate responses by predicting relevant patterns from your input (the prompt). A prompt is not a search query; it is an instruction. When a prompt lacks a clear task or context, the AI must guess what you want, producing generic or irrelevant answers.',
    learningObjectives: [
      'Distinguish between Artificial Intelligence, Generative AI, and Large Language Models',
      'Identify why vague prompts lead to unreliable AI responses',
      'Rewrite an unclear prompt with a specific task and audience',
      'Understand how context shapes AI output relevance',
    ],
    estimatedMinutes: 12,
    difficulty: 'Beginner' as const,
    xpReward: 100,
    badgeSlug: 'ai-explorer',
    isPublished: true,
  },
  {
    slug: 'the-prompt-repair-shop',
    order: 2,
    weekLabel: 'Week 2 – Components of Effective Prompts',
    title: 'The Prompt Repair Shop',
    subtitle: 'Rebuild broken prompts using the six core prompt components',
    storyContext:
      'AIVA is now online, but incoming user prompts are missing critical details—no target audience, no constraints, and no output format. Step into the Prompt Repair Shop to diagnose and rebuild broken prompts.',
    conceptExplanation:
      'Effective prompts do not need to be long; they need to be complete. The six key components are: (1) Clear Instruction (what to do), (2) Context (background situation), (3) Role (perspective to adopt), (4) Target Audience (who it is for), (5) Constraints (limits, tone, length), and (6) Output Format (table, bullets, JSON, etc.).',
    learningObjectives: [
      'Identify the six core components of an effective prompt',
      'Diagnose which missing component causes a specific output failure',
      'Transform a vague prompt into a complete, structured instruction',
      'Verify your repaired prompt in a live Gemini simulation',
    ],
    estimatedMinutes: 18,
    difficulty: 'Intermediate' as const,
    xpReward: 200,
    badgeSlug: 'prompt-architect',
    isPublished: true,
  },
  {
    slug: 'the-prompt-arena',
    order: 3,
    weekLabel: 'Week 3 – Prompting Techniques',
    title: 'The Prompt Arena',
    subtitle: 'Select and apply the right prompting technique for real-world scenarios',
    storyContext:
      'AIVA’s advanced instruction engine is misfiring because every problem is being treated the same way. Enter the Prompt Arena to master Zero-shot, Few-shot, Role-based, and Structured prompting across Education, Business, Content Creation, and Data Analysis.',
    conceptExplanation:
      'Different tasks call for different prompting techniques. Zero-shot works for straightforward tasks. Few-shot provides 2–3 input/output examples so the AI matches your exact pattern. Role-based prompting sets expertise and tone. Structured prompting uses clear sections, labels, or schemas for consistent, parseable outputs.',
    learningObjectives: [
      'Select the optimal prompting technique for a given scenario',
      'Convert a basic request into an effective Role-based prompt',
      'Demonstrate Few-shot prompting using clear input-output examples',
      'Build and test a Structured prompt for business data analysis',
    ],
    estimatedMinutes: 22,
    difficulty: 'Advanced' as const,
    xpReward: 300,
    badgeSlug: 'prompt-strategist',
    isPublished: true,
  },
  {
    slug: 'the-ai-final-boss',
    order: 4,
    weekLabel: 'Week 4 – Evaluation, Refinement and Responsible AI',
    title: 'The AI Final Boss',
    subtitle: 'Evaluate AI outputs, catch hallucinations, and apply human verification',
    storyContext:
      'AIVA is nearly restored, but its responses still contain occasional confident-sounding inaccuracies and unsupported claims. In this final mission, you must prove you can critically evaluate AI outputs, refine weak prompts, and enforce responsible AI practices.',
    conceptExplanation:
      'Prompt engineering does not end when the AI replies. Models can hallucinate—generating plausible-sounding but unsupported facts—or miss important nuance. Responsible practitioners evaluate outputs for accuracy, relevance, and clarity, refine prompts when outputs fall short, and require human verification for high-stakes decisions.',
    learningObjectives: [
      'Spot unsupported claims and hallucinations in AI-generated text',
      'Identify scenarios where human verification is mandatory',
      'Refine a weak prompt based on observed output flaws',
      'Execute and evaluate a complete prompt in the final Gemini simulation',
    ],
    estimatedMinutes: 25,
    difficulty: 'Mastery' as const,
    xpReward: 400,
    badgeSlug: 'certified-prompt-engineer',
    isPublished: true,
  },
];

export async function seedDatabase(options: { seedDemoUsers?: boolean } = {}): Promise<void> {
  // 1. Seed Badges
  for (const badge of BADGE_SEEDS) {
    await Badge.findOneAndUpdate({ slug: badge.slug }, badge, { upsert: true, new: true });
  }

  // 2. Seed Missions
  const missionMap = new Map<number, string>();
  for (const mission of MISSION_SEEDS) {
    const doc = await Mission.findOneAndUpdate({ slug: mission.slug }, mission, {
      upsert: true,
      new: true,
    });
    missionMap.set(mission.order, String(doc._id));
  }

  // 3. Seed Challenges for all 4 Missions
  const m1 = missionMap.get(1)!;
  const m2 = missionMap.get(2)!;
  const m3 = missionMap.get(3)!;
  const m4 = missionMap.get(4)!;

  const challenges = [
    // ================= MISSION 1 =================
    {
      missionId: m1,
      slug: 'm1-identify-vague-prompt',
      order: 1,
      title: 'Isolate the Failing Terminal Log',
      type: 'multiple_choice',
      gameplayMode: 'decision_scenario',
      instructions:
        'AIVA’s parser stalled on one of these four incoming requests. Inspect each terminal log and isolate the vague prompt causing AIVA to guess blindly.',
      scenario:
        'Lab Diagnostic: Three trainees sent clear, structured requests. One sent an underspecified prompt that triggered AIVA’s fallback loop.',
      decisionBranches: [
        {
          id: 'a',
          actionLabel: 'Flag Log A: "Summarize the water cycle in 4 bullet points for a 6th-grade science student."',
          outcomeType: 'problem',
          consequence: 'System Check: Log A actually succeeded—it has a clear task, format (4 bullets), and audience (6th grader). AIVA is still stalling.',
          repairNeeded: 'Look for a log with no task scope, no audience, and no output format.',
        },
        {
          id: 'b',
          actionLabel: 'Flag Log B: "Tell me about space."',
          outcomeType: 'optimal',
          consequence: 'Parser Restored! "Tell me about space" gave AIVA zero direction on topic depth, audience, or format—causing the stall.',
        },
        {
          id: 'c',
          actionLabel: 'Flag Log C: "List 3 pros and 3 cons of remote work for small software teams in a comparison table."',
          outcomeType: 'problem',
          consequence: 'System Check: Log C is well-structured with quantity, audience, and table format.',
          repairNeeded: 'Inspect the shortest, most open-ended log.',
        },
        {
          id: 'd',
          actionLabel: 'Flag Log D: "Draft a polite 100-word email declining a meeting invitation due to a schedule conflict."',
          outcomeType: 'problem',
          consequence: 'System Check: Log D specifies tone, word count, and purpose.',
          repairNeeded: 'Look for the prompt that leaves everything up to guesswork.',
        },
      ],
      expectedOutcome: 'Identify the prompt that gives the AI no clear direction.',
      hints: [
        'Look for a prompt that does not specify what kind of output is wanted or who it is for.',
        'Specific prompts state an action verb, a topic scope, and a format or audience.',
      ],
      xpReward: 25,
      bonusXp: 10,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'Summarize the water cycle in 4 bullet points for a 6th-grade science student.',
          isCorrect: false,
          explanation:
            'This prompt is clear: it specifies the task (summarize), topic (water cycle), format (4 bullet points), and audience (6th-grade student).',
        },
        {
          id: 'b',
          text: 'Tell me about space.',
          isCorrect: true,
          explanation:
            'Correct! "Tell me about space" is overly broad—it does not specify which aspect of space, the depth, the audience, or the desired format.',
        },
        {
          id: 'c',
          text: 'List 3 pros and 3 cons of remote work for small software teams in a comparison table.',
          isCorrect: false,
          explanation:
            'This prompt clearly defines the quantity, topic, audience, and output format.',
        },
        {
          id: 'd',
          text: 'Draft a polite 100-word email declining a meeting invitation due to a schedule conflict.',
          isCorrect: false,
          explanation:
            'This prompt specifies tone, word count, purpose, and key detail.',
        },
      ],
    },
    {
      missionId: m1,
      slug: 'm1-match-ai-concepts',
      order: 2,
      title: 'Calibrate Core AI Modules',
      type: 'matching',
      gameplayMode: 'concept_calibration',
      instructions:
        'Match each foundational AI term with its accurate definition to restore AIVA’s glossary.',
      scenario:
        'AIVA’s terminology index was scrambled during the outage. Pair each term with its correct meaning.',
      expectedOutcome: 'All four AI concepts are accurately paired with their definitions.',
      hints: [
        'Generative AI creates new content, whereas traditional AI is the broader field.',
        'An LLM is specifically trained on vast amounts of text to understand and generate language.',
      ],
      xpReward: 25,
      bonusXp: 10,
      passingScore: 75,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      matchPairs: [
        {
          id: 'ai',
          term: 'Artificial Intelligence (AI)',
          definition:
            'The broad field of computer science focused on building systems capable of tasks that typically require human intelligence.',
        },
        {
          id: 'genai',
          term: 'Generative AI',
          definition:
            'A subset of AI that creates new content—such as text, images, code, or audio—based on learned patterns.',
        },
        {
          id: 'llm',
          term: 'Large Language Model (LLM)',
          definition:
            'A generative AI model trained on massive text datasets to understand context and predict coherent language.',
        },
        {
          id: 'prompt',
          term: 'Prompt',
          definition:
            'The structured input or instruction a user gives an AI system to guide its response.',
        },
      ],
    },
    {
      missionId: m1,
      slug: 'm1-improve-unclear-prompt',
      order: 3,
      title: 'Repair AIVA’s Explanation Module',
      type: 'prompt_writing',
      gameplayMode: 'system_repair',
      diagnosticReport: {
        brokenModule: 'AIVA Explanation Core v1.2',
        symptom: 'Output is overly academic and unreadable for elementary students.',
        weakPrompt: 'Explain photosynthesis.',
        weakResponse:
          'Photosynthesis is an anabolic biochemical pathway wherein photoautotrophs transduce electromagnetic radiation into chemical bond energy via chlorophyll-mediated photophosphorylation...',
        systemError: 'ERR_AUDIENCE_AND_FORMAT_MISSING',
      },
      instructions:
        'Rewrite the weak prompt below so AIVA explains photosynthesis clearly to a 10-year-old student using a simple everyday analogy and a short 3-step summary.',
      scenario: 'Weak prompt: "Explain photosynthesis."',
      starterPrompt: 'Explain photosynthesis.',
      expectedOutcome:
        'A clear, concise prompt specifying the topic (photosynthesis), target audience (10-year-old / elementary student), an everyday analogy, and a brief 3-step or structured summary.',
      hints: [
        'Who is the explanation for? Mentioning the learner’s age or level helps AIVA choose the right vocabulary.',
        'Ask for a concrete analogy (like a kitchen or solar-powered factory) and a short 3-step breakdown.',
      ],
      xpReward: 35,
      bonusXp: 15,
      passingScore: 70,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Task clarity',
          maxScore: 30,
          description: 'Clearly asks the AI to explain photosynthesis.',
          required: true,
        },
        {
          name: 'Audience & tone',
          maxScore: 25,
          description: 'Specifies a 10-year-old or beginner-friendly level.',
          required: true,
        },
        {
          name: 'Constraints & analogy',
          maxScore: 25,
          description: 'Requests a simple everyday analogy or relatable comparison.',
          required: true,
        },
        {
          name: 'Output format',
          maxScore: 20,
          description: 'Requests a short 3-step summary or clear structure.',
          required: false,
        },
      ],
    },
    {
      missionId: m1,
      slug: 'm1-why-context-matters',
      order: 4,
      title: 'Branching Decision: Context Configuration',
      type: 'multiple_choice',
      gameplayMode: 'decision_scenario',
      decisionBranches: [
        {
          id: 'a',
          actionLabel: 'Report a hardware fault: AIVA’s model cannot write short messages.',
          outcomeType: 'problem',
          consequence: 'False Alarm: AIVA’s model is healthy. It only wrote a 4-paragraph corporate letter because it lacked channel and tone context.',
          repairNeeded: 'Check what information was missing from the user’s original 4-word prompt.',
        },
        {
          id: 'b',
          actionLabel: 'Diagnose Missing Context: Add the running club, SMS channel, and friendly tone.',
          outcomeType: 'optimal',
          consequence: 'Module Calibrated! Providing channel (SMS), sender (running club), and tone aligns AIVA’s output immediately.',
        },
        {
          id: 'c',
          actionLabel: 'Trim the prompt further: 4 words was already too long.',
          outcomeType: 'problem',
          consequence: 'Degraded Output: Removing more words makes AIVA guess even more wildly.',
          repairNeeded: 'Clarity requires relevant context, not fewer words.',
        },
        {
          id: 'd',
          actionLabel: 'Switch to code mode: Natural language cannot control tone.',
          outcomeType: 'problem',
          consequence: 'Unnecessary Complexity: Plain-language context controls tone and length reliably without code.',
          repairNeeded: 'Look for the explanation centered on missing context.',
        },
      ],
      instructions:
        'Read the scenario and choose why AIVA gave an unhelpful answer, and how context fixes it.',
      scenario:
        'A user typed: "Write a welcome message." AIVA replied with a formal 4-paragraph corporate onboarding letter—even though the user wanted a friendly 2-sentence SMS for a local running club.',
      expectedOutcome: 'Recognize that missing context (channel, organization, tone) forced the AI to guess.',
      hints: [
        'Did the user tell AIVA what the welcome message was for or where it would be sent?',
      ],
      xpReward: 25,
      bonusXp: 10,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'AIVA’s model is broken and cannot write short messages.',
          isCorrect: false,
          explanation: 'LLMs can easily write short messages when given length and channel context.',
        },
        {
          id: 'b',
          text: 'The prompt lacked context (the running club, SMS channel, and friendly tone), so AIVA guessed a generic corporate style.',
          isCorrect: true,
          explanation:
            'Exactly right! Adding context—who is sending it, to whom, and on what channel—aligns the AI’s output with your real need.',
        },
        {
          id: 'c',
          text: 'The prompt was too long and confused the AI.',
          isCorrect: false,
          explanation: 'The prompt was only four words—it was too underspecified, not too long.',
        },
        {
          id: 'd',
          text: 'AI assistants can only write formal letters unless you use code.',
          isCorrect: false,
          explanation: 'Plain-language tone and format instructions work without any code.',
        },
      ],
    },

    // ================= MISSION 2 =================
    {
      missionId: m2,
      slug: 'm2-diagnose-missing-component',
      order: 1,
      title: 'Diagnose the Missing Component',
      type: 'multiple_choice',
      gameplayMode: 'decision_scenario',
      decisionBranches: [
        {
          id: 'a',
          actionLabel: 'Add a Role ("Act as a career coach")',
          outcomeType: 'problem',
          consequence: 'Redundant: The prompt already assigns the career coach role, so AIVA still outputs a 900-word essay.',
          repairNeeded: 'Look at what controls structure and length.',
        },
        {
          id: 'b',
          actionLabel: 'Add a Target Audience ("CS graduate")',
          outcomeType: 'problem',
          consequence: 'Redundant: The CS graduate audience is already specified.',
          repairNeeded: 'Identify what turns an essay into a quick 10-minute checklist.',
        },
        {
          id: 'c',
          actionLabel: 'Specify Output Format (Checklist) & Length Constraints',
          outcomeType: 'optimal',
          consequence: 'Diagnosis Confirmed! Adding a scannable checklist format and length limit fixes the 900-word essay issue.',
        },
        {
          id: 'd',
          actionLabel: 'Rewrite the Clear Instruction',
          outcomeType: 'partial',
          consequence: 'Partial Fix: The instruction ("Write interview tips") was already clear, though without a format constraint AIVA still writes too much.',
          repairNeeded: 'Target Output Format and Constraints directly.',
        },
      ],
      instructions:
        'A trainee wrote: "Act as a career coach. Write interview tips for a recent computer science graduate." Which key prompt component is still missing if they need a quick, scannable checklist?',
      scenario:
        'AIVA returned a dense 900-word essay instead of a quick checklist the student could review 10 minutes before an interview.',
      expectedOutcome: 'Identify that Expected Output Format and Constraints (length/scannability) were missing.',
      hints: [
        'The Role (career coach), Task (interview tips), and Audience (CS graduate) are already present.',
      ],
      xpReward: 40,
      bonusXp: 15,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'Role',
          isCorrect: false,
          explanation: 'The role ("career coach") is already included.',
        },
        {
          id: 'b',
          text: 'Target Audience',
          isCorrect: false,
          explanation: 'The target audience ("recent computer science graduate") is already specified.',
        },
        {
          id: 'c',
          text: 'Output Format and Length Constraints',
          isCorrect: true,
          explanation:
            'Correct! Without specifying a checklist format and length limit, the model defaulted to a long essay.',
        },
        {
          id: 'd',
          text: 'Clear Instruction',
          isCorrect: false,
          explanation: 'The instruction ("Write interview tips") is clear, though the format was unspecified.',
        },
      ],
    },
    {
      missionId: m2,
      slug: 'm2-assemble-prompt-workbench',
      order: 2,
      title: 'Workbench: Assemble a Launch Announcement Prompt',
      type: 'prompt_writing',
      gameplayMode: 'assembly_puzzle',
      instructions:
        'Use the Prompt Engineering Workbench to select and arrange the relevant building blocks (skipping irrelevant distractors) to instruct AIVA to draft a concise product launch email for a new eco-friendly water bottle.',
      scenario:
        'Scenario: Your team is launching an insulated stainless-steel water bottle for busy commuters. You need a 150-word launch email with a subject line and 3 key benefit bullets.',
      starterPrompt: '',
      expectedOutcome:
        'A cohesive prompt combining Role/Context, Instruction (write launch email), Audience (commuters), Constraints (150 words), and Output Format (subject line + 3 benefit bullets).',
      hints: [
        'You do not need every block—skip any distractor blocks that do not fit a commuter product launch.',
        'Order your blocks logically: Role/Context -> Instruction & Audience -> Constraints & Output Format.',
      ],
      xpReward: 60,
      bonusXp: 20,
      passingScore: 70,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      assemblyBlocks: [
        {
          id: 'blk-role',
          category: 'Role',
          label: 'Product Copywriter Role',
          snippet: 'Act as a senior product marketing copywriter.',
        },
        {
          id: 'blk-context',
          category: 'Context',
          label: 'Eco-Bottle Launch Context',
          snippet: 'We are launching an eco-friendly, insulated stainless-steel water bottle.',
        },
        {
          id: 'blk-instruction',
          category: 'Instruction',
          label: 'Draft Launch Email',
          snippet: 'Write a persuasive product launch email.',
        },
        {
          id: 'blk-audience',
          category: 'Audience',
          label: 'Busy Commuters',
          snippet: 'Target busy daily commuters who value convenience and sustainability.',
        },
        {
          id: 'blk-constraints',
          category: 'Constraints',
          label: '150-Word Limit',
          snippet: 'Keep the email under 150 words with an upbeat, clear tone.',
        },
        {
          id: 'blk-format',
          category: 'Output Format',
          label: 'Subject + 3 Bullets',
          snippet: 'Include a catchy subject line and 3 short benefit bullet points.',
        },
        {
          id: 'blk-distractor-1',
          category: 'Constraints',
          label: 'Distractor: Legal Contract Tone',
          snippet: 'Use formal legal contract terminology and cite maritime law.',
          isDistractor: true,
        },
        {
          id: 'blk-distractor-2',
          category: 'Output Format',
          label: 'Distractor: 20-Page Whitepaper',
          snippet: 'Format as a 20-page academic whitepaper with footnotes.',
          isDistractor: true,
        },
      ],
      rubricCriteria: [
        {
          name: 'Task & context',
          maxScore: 30,
          description: 'Includes the launch email task and eco-friendly water bottle context.',
          required: true,
        },
        {
          name: 'Audience & role',
          maxScore: 20,
          description: 'Identifies commuters as the audience (and helpful copywriter role).',
          required: true,
        },
        {
          name: 'Constraints & format',
          maxScore: 30,
          description: 'Includes word limit and subject line + 3 bullets format.',
          required: true,
        },
        {
          name: 'Signal-to-noise (no distractors)',
          maxScore: 20,
          description: 'Avoids irrelevant distractors like maritime law or 20-page whitepapers.',
          required: true,
        },
      ],
    },
    {
      missionId: m2,
      slug: 'm2-repair-marketing-prompt',
      order: 3,
      title: 'Repair & Simulate: The Marketing Plan',
      type: 'prompt_simulation',
      gameplayMode: 'system_repair',
      diagnosticReport: {
        brokenModule: 'AIVA Campaign Planner v2.0',
        symptom: 'AIVA returned a generic textbook definition instead of an actionable plan.',
        weakPrompt: 'Write something about marketing.',
        weakResponse:
          'Marketing is the process of promoting, selling, and distributing a product or service. It involves market research, advertising, and customer engagement...',
        systemError: 'ERR_MISSING_ALL_6_COMPONENTS',
      },
      instructions:
        'Transform the weak prompt "Write something about marketing." into a complete, effective prompt for a newly launched clothing business targeting college students. Include clear instructions, context, audience, constraints, and an expected output format—then test it live on AIVA.',
      scenario:
        'Weak prompt: "Write something about marketing."\n\nTarget scenario: A newly launched campus clothing brand needs a practical 7-day social media marketing plan for college students, beginner-friendly, with each day showing a content idea, caption suggestion, and recommended platform in a structured table.',
      starterPrompt: 'Write something about marketing.',
      expectedOutcome:
        'A well-structured prompt communicating: (1) a 7-day social media marketing plan, (2) context of a new clothing business, (3) college student audience, (4) beginner-friendly tone/constraints, and (5) a table format containing day, content idea, caption, and platform.',
      hints: [
        'Use the 6-part guide: Role (e.g., social media strategist), Task (7-day plan), Context (new clothing brand), Audience (college students), Constraints (beginner-friendly), Format (table with columns).',
        'You do not need to copy any exact wording—just make sure all key requirements are clear.',
      ],
      xpReward: 80,
      bonusXp: 30,
      passingScore: 70,
      simulationEnabled: true,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Task clarity',
          maxScore: 25,
          description: 'Clearly requests a 7-day social media marketing plan.',
          required: true,
        },
        {
          name: 'Context and relevance',
          maxScore: 20,
          description: 'Includes the context of a newly launched clothing business.',
          required: true,
        },
        {
          name: 'Role/audience',
          maxScore: 15,
          description: 'Identifies college students as the target audience (and optionally an expert role).',
          required: true,
        },
        {
          name: 'Constraints',
          maxScore: 15,
          description: 'Includes practical constraints such as beginner-friendly tone or actionable scope.',
          required: true,
        },
        {
          name: 'Output format',
          maxScore: 15,
          description: 'Specifies a table or structured format with day, content idea, caption, and platform.',
          required: true,
        },
        {
          name: 'Task-specific effectiveness',
          maxScore: 10,
          description: 'Overall coherence and likelihood of producing an immediately usable plan.',
          required: true,
        },
      ],
      outputRubric:
        'Check whether the AI-generated response actually delivers a 7-day plan for a new clothing brand aimed at college students, formatted clearly (ideally a table) with content ideas, captions, and platforms.',
    },

    // ================= MISSION 3 =================
    {
      missionId: m3,
      slug: 'm3-select-technique',
      order: 1,
      title: 'Arena Decision: Select Prompting Technique',
      type: 'multiple_choice',
      gameplayMode: 'decision_scenario',
      decisionBranches: [
        {
          id: 'a',
          actionLabel: 'Deploy Zero-Shot Prompting',
          outcomeType: 'problem',
          consequence: 'Output Mismatch: Without examples, AIVA invents its own category names instead of "BILL-02" or "TECH-09".',
          repairNeeded: 'Choose a technique that demonstrates your exact internal codes.',
        },
        {
          id: 'b',
          actionLabel: 'Deploy Few-Shot Prompting (2–3 labeled examples)',
          outcomeType: 'optimal',
          consequence: 'Arena Victory! Showing 2–3 ticket-to-code examples locks AIVA onto your exact taxonomy.',
        },
        {
          id: 'c',
          actionLabel: 'Deploy Open-Ended Brainstorming',
          outcomeType: 'problem',
          consequence: 'Output Drift: Brainstorming generates creative ideas rather than strict classification.',
          repairNeeded: 'We need deterministic pattern matching.',
        },
        {
          id: 'd',
          actionLabel: 'Deploy Single-Word Prompting',
          outcomeType: 'problem',
          consequence: 'Parser Failure: Single words cannot convey custom internal category rules.',
          repairNeeded: 'Provide examples of the desired input-output mapping.',
        },
      ],
      instructions:
        'A data analyst wants AIVA to classify 50 support tickets into custom internal category codes (e.g., "BILL-02", "TECH-09") using exact company formatting. Which technique is best?',
      scenario: 'Domain: Data Analysis & Customer Support Operations.',
      expectedOutcome: 'Recognize that Few-shot prompting teaches custom formats and classifications via examples.',
      hints: [
        'When the AI must follow a custom company taxonomy it has never seen before, showing examples works best.',
      ],
      xpReward: 50,
      bonusXp: 15,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'Zero-shot prompting',
          isCorrect: false,
          explanation: 'Zero-shot gives no examples, so the AI will not know your internal codes.',
        },
        {
          id: 'b',
          text: 'Few-shot prompting',
          isCorrect: true,
          explanation:
            'Correct! Providing 2–3 labeled input-output examples teaches the model your exact category codes and formatting.',
        },
        {
          id: 'c',
          text: 'Open-ended brainstorming',
          isCorrect: false,
          explanation: 'Brainstorming encourages variety rather than strict classification.',
        },
        {
          id: 'd',
          text: 'Single-word prompting',
          isCorrect: false,
          explanation: 'Single-word prompts lack instructions and examples.',
        },
      ],
    },
    {
      missionId: m3,
      slug: 'm3-role-based-education',
      order: 2,
      title: 'Repair with Role-Based Prompting',
      type: 'prompt_writing',
      gameplayMode: 'system_repair',
      diagnosticReport: {
        brokenModule: 'AIVA Tutoring Interface',
        symptom: 'AIVA dumped a 5-page lecture instead of guiding the student.',
        weakPrompt: 'Help me study cellular respiration.',
        weakResponse:
          'Cellular respiration consists of glycolysis, pyruvate oxidation, the citric acid cycle, and oxidative phosphorylation. Here is the complete 2,000-word breakdown...',
        systemError: 'ERR_NO_PERSONA_OR_INTERACTION_CONSTRAINT',
      },
      instructions:
        'Convert the basic prompt below into a Role-based prompt where AIVA acts as a patient high school biology tutor helping a student prepare for a quiz on cellular respiration—without giving away answers immediately.',
      scenario: 'Domain: Education\nBasic prompt: "Help me study cellular respiration."',
      starterPrompt: 'Help me study cellular respiration.',
      expectedOutcome:
        'Assigns a clear tutor/mentor role, sets a supportive/Socratic tone, specifies the student level and topic (cellular respiration), and includes a constraint to ask guiding questions rather than dumping answers.',
      hints: [
        'Start with "Act as a..." or "You are a..." to anchor AIVA’s persona.',
        'Add a constraint like "Ask me one question at a time and give hints before revealing the answer."',
      ],
      xpReward: 60,
      bonusXp: 20,
      passingScore: 70,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Role definition',
          maxScore: 30,
          description: 'Clearly assigns a biology tutor / educator role with appropriate tone.',
          required: true,
        },
        {
          name: 'Task clarity',
          maxScore: 25,
          description: 'Focuses on interactive quiz preparation for cellular respiration.',
          required: true,
        },
        {
          name: 'Constraints',
          maxScore: 25,
          description: 'Instructs the AI to guide/quiz the student rather than giving answers immediately.',
          required: true,
        },
        {
          name: 'Audience & context',
          maxScore: 20,
          description: 'Identifies the high school student context.',
          required: false,
        },
      ],
    },
    {
      missionId: m3,
      slug: 'm3-few-shot-content',
      order: 3,
      title: 'Few-Shot Lab: Review Classifier',
      type: 'prompt_writing',
      gameplayMode: 'prompt_simulator',
      instructions:
        'Write a Few-shot prompt with at least 2 input-output examples that teaches AIVA to extract Sentiment (Positive/Neutral/Negative) and Key Topic from product reviews, followed by a new review to classify.',
      scenario:
        'Domain: Content Creation & Customer Insights\nNew review to classify: "The backpack zippers feel sturdy, but the shoulder strap arrived frayed."',
      starterPrompt: '',
      expectedOutcome:
        'Contains a brief instruction, at least 2 consistent Input -> Output examples showing Sentiment and Key Topic, and the final target review.',
      hints: [
        'Format examples consistently, e.g.:\nReview: "Fast shipping and great fabric!" -> Sentiment: Positive | Topic: Delivery & Fabric',
        'Include at least two distinct examples before the final review.',
      ],
      xpReward: 70,
      bonusXp: 20,
      passingScore: 70,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Few-shot examples',
          maxScore: 40,
          description: 'Includes at least 2 clear, consistent input-output examples.',
          required: true,
        },
        {
          name: 'Task clarity',
          maxScore: 25,
          description: 'Clearly states the classification/extraction task.',
          required: true,
        },
        {
          name: 'Output format consistency',
          maxScore: 20,
          description: 'Examples and target follow a consistent Sentiment + Key Topic format.',
          required: true,
        },
        {
          name: 'Target input included',
          maxScore: 15,
          description: 'Includes the new backpack review at the end for classification.',
          required: true,
        },
      ],
    },
    {
      missionId: m3,
      slug: 'm3-structured-business-prompt',
      order: 4,
      title: 'Terminal Simulation: Q3 Café Analysis',
      type: 'prompt_simulation',
      gameplayMode: 'prompt_simulator',
      instructions:
        'Write a Structured prompt (using clear labeled sections or numbered requirements) asking AIVA to analyze a small café’s quarterly expenses and produce an executive summary, top 3 cost-saving opportunities, and risks—then run it in the live simulator.',
      scenario:
        'Domain: Business & Data Analysis\nData to include in your prompt: Q3 Café Expenses — Coffee Beans: $4,200; Milk & Dairy: $2,800; Packaging: $1,900; Utilities: $1,650; Staff Overtime: $2,400.',
      starterPrompt: '',
      expectedOutcome:
        'A structured prompt that includes the Q3 expense figures, defines clear output sections (Executive Summary, Top 3 Cost-Saving Opportunities, Risks), and sets concise business constraints.',
      hints: [
        'Include the actual Q3 expense numbers in your prompt so AIVA does not invent data!',
        'Use labeled sections like ### Context, ### Data, ### Output Format.',
      ],
      xpReward: 90,
      bonusXp: 30,
      passingScore: 70,
      simulationEnabled: true,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Structured organization',
          maxScore: 25,
          description: 'Uses clear labeled sections, delimiters, or numbered structure.',
          required: true,
        },
        {
          name: 'Data & context inclusion',
          maxScore: 25,
          description: 'Includes the provided Q3 café expense figures accurately.',
          required: true,
        },
        {
          name: 'Output format',
          maxScore: 25,
          description: 'Requests Executive Summary, Top 3 Cost-Saving Opportunities, and Risks.',
          required: true,
        },
        {
          name: 'Constraints & tone',
          maxScore: 25,
          description: 'Sets practical business tone and conciseness constraints.',
          required: true,
        },
      ],
      outputRubric:
        'Verify that the AI output uses the provided Q3 expense figures without inventing numbers, and includes an Executive Summary, 3 cost-saving ideas, and risks.',
    },

    // ================= MISSION 4 =================
    {
      missionId: m4,
      slug: 'm4-spot-hallucination',
      order: 1,
      title: 'Prompt Detective: Spot Unsupported Claims',
      type: 'multiple_choice',
      gameplayMode: 'prompt_detective',
      detectiveClues: [
        {
          id: 'a',
          claimText: '1. Water helps regulate body temperature.',
          isUnsupported: false,
          evidenceNote: 'Verified physiological principle.',
        },
        {
          id: 'b',
          claimText: '2. Staying hydrated supports cognitive focus.',
          isUnsupported: false,
          evidenceNote: 'Supported by standard hydration research.',
        },
        {
          id: 'c',
          claimText: '3. A 2029 Harvard Mars Institute study proved drinking 4.2 liters daily doubles IQ within 48 hours.',
          isUnsupported: true,
          evidenceNote: 'HALLUCINATION: Fabricated future date (2029), nonexistent institute, and implausible claim.',
        },
        {
          id: 'd',
          claimText: '4. Water aids digestion and nutrient transport.',
          isUnsupported: false,
          evidenceNote: 'Standard, accurate biology principle.',
        },
      ],
      instructions:
        'Inspect AIVA’s output below and identify which statement is a hallucination or unsupported claim that must be flagged.',
      scenario:
        'Prompt given to AIVA: "Summarize the benefits of drinking water based only on standard hydration principles."\n\nAIVA Output:\n1. Water helps regulate body temperature.\n2. Staying hydrated supports cognitive focus.\n3. A 2029 Harvard Mars Institute study proved drinking 4.2 liters daily doubles IQ within 48 hours.\n4. Water aids digestion and nutrient transport.',
      expectedOutcome: 'Identify statement 3 as a fabricated, unsupported claim.',
      hints: [
        'Look for a specific-sounding citation or extraordinary claim that cannot be real.',
      ],
      xpReward: 60,
      bonusXp: 15,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'Statement 1: Water helps regulate body temperature.',
          isCorrect: false,
          explanation: 'This is a well-established physiological fact.',
        },
        {
          id: 'b',
          text: 'Statement 2: Staying hydrated supports cognitive focus.',
          isCorrect: false,
          explanation: 'Mild dehydration is known to impair focus; this is accurate.',
        },
        {
          id: 'c',
          text: 'Statement 3: The 2029 Harvard Mars Institute study claiming 4.2L doubles IQ.',
          isCorrect: true,
          explanation:
            'Correct! AI models can invent plausible-sounding institutions, dates, and statistics. Always verify specific citations and extraordinary claims.',
        },
        {
          id: 'd',
          text: 'Statement 4: Water aids digestion and nutrient transport.',
          isCorrect: false,
          explanation: 'This is a standard, accurate biology principle.',
        },
      ],
    },
    {
      missionId: m4,
      slug: 'm4-human-verification',
      order: 2,
      title: 'Quality Control: Human Verification Triage',
      type: 'multiple_choice',
      gameplayMode: 'decision_scenario',
      decisionBranches: [
        {
          id: 'a',
          actionLabel: 'Gate Scenario A: Team-building icebreaker questions',
          outcomeType: 'problem',
          consequence: 'Over-Escalation: Icebreakers are low-stakes; human sign-off is optional.',
          repairNeeded: 'Focus on scenarios where an AI error causes real harm.',
        },
        {
          id: 'b',
          actionLabel: 'Gate Scenario B: Medication dosage & legal liability waiver',
          outcomeType: 'optimal',
          consequence: 'Quality Gate Enforced! Medical and legal outputs are high-stakes and strictly require qualified human verification.',
        },
        {
          id: 'c',
          actionLabel: 'Gate Scenario C: Newsletter subject line ideas',
          outcomeType: 'problem',
          consequence: 'Over-Escalation: Marketing subject lines are low-risk creative drafts.',
          repairNeeded: 'Look for high-stakes medical, legal, or financial decisions.',
        },
        {
          id: 'd',
          actionLabel: 'Gate Scenario D: Alphabetizing book titles',
          outcomeType: 'problem',
          consequence: 'Over-Escalation: Simple text sorting carries minimal risk.',
          repairNeeded: 'Identify the domain where hallucinations can harm people.',
        },
      ],
      instructions:
        'Which scenario most strictly requires qualified human verification before acting on an AI-generated response?',
      scenario: 'Evaluating responsible AI deployment in the workplace.',
      expectedOutcome: 'Recognize high-stakes domains (medical, legal, financial, safety) require human review.',
      hints: [
        'Think about where an AI error could cause physical, legal, or financial harm.',
      ],
      xpReward: 60,
      bonusXp: 15,
      passingScore: 100,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      options: [
        {
          id: 'a',
          text: 'Brainstorming 5 team-building icebreaker questions for a Friday meeting.',
          isCorrect: false,
          explanation: 'Low-stakes creative brainstorming does not carry significant risk.',
        },
        {
          id: 'b',
          text: 'Drafting a medication dosage recommendation and legal liability waiver for patients.',
          isCorrect: true,
          explanation:
            'Correct! Medical and legal decisions are high-stakes domains where AI hallucinations can cause serious harm and require qualified human review.',
        },
        {
          id: 'c',
          text: 'Generating three subject line ideas for a newsletter.',
          isCorrect: false,
          explanation: 'Marketing copy ideas are low-risk and easily reviewed by the sender.',
        },
        {
          id: 'd',
          text: 'Formatting a list of book titles into alphabetical order.',
          isCorrect: false,
          explanation: 'Simple text formatting is low-risk.',
        },
      ],
    },
    {
      missionId: m4,
      slug: 'm4-refine-weak-prompt',
      order: 3,
      title: 'Repair AIVA’s Grounding Guardrails',
      type: 'prompt_writing',
      gameplayMode: 'system_repair',
      diagnosticReport: {
        brokenModule: 'AIVA Fact-Grounding Filter',
        symptom: 'AIVA fabricated exact 2025 adoption percentages to sound confident.',
        weakPrompt: 'Give me statistics on electric vehicle adoption in 2025.',
        weakResponse:
          'In 2025, exactly 68.4% of all global vehicles sold were electric, led by a 94.1% adoption rate across every region...',
        systemError: 'ERR_UNGROUNDED_STATISTICS_HALLUCINATION',
      },
      instructions:
        'AIVA was asked "Give me statistics on electric vehicle adoption in 2025." and invented fake percentages. Rewrite the prompt to include grounding instructions, uncertainty handling (telling AIVA to state what it cannot verify), and a clear scope.',
      scenario: 'Weak prompt: "Give me statistics on electric vehicle adoption in 2025."',
      starterPrompt: 'Give me statistics on electric vehicle adoption in 2025.',
      expectedOutcome:
        'A refined prompt that instructs the AI not to fabricate statistics, to clearly state uncertainty or knowledge cutoffs, and to distinguish verified trends from estimates.',
      hints: [
        'Add an explicit instruction like: "Do not invent numbers or citations. If exact verified figures are unavailable, state that clearly."',
        'Specify what kind of overview you want (e.g., key adoption drivers and caveats).',
      ],
      xpReward: 80,
      bonusXp: 25,
      passingScore: 70,
      simulationEnabled: false,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Anti-hallucination constraints',
          maxScore: 35,
          description: 'Explicitly instructs the AI not to fabricate stats or citations and to admit uncertainty.',
          required: true,
        },
        {
          name: 'Task clarity',
          maxScore: 25,
          description: 'Clearly defines the EV adoption information requested.',
          required: true,
        },
        {
          name: 'Context & scope',
          maxScore: 20,
          description: 'Narrows the scope (region, factors, or verified trends).',
          required: true,
        },
        {
          name: 'Output format',
          maxScore: 20,
          description: 'Requests structured presentation with caveats or verification notes.',
          required: false,
        },
      ],
    },
    {
      missionId: m4,
      slug: 'm4-final-boss-simulation',
      order: 4,
      title: 'Final Recovery: End-to-End Prompt & Output Rescue',
      type: 'prompt_simulation',
      gameplayMode: 'prompt_simulator',
      instructions:
        'Write a complete, responsible prompt for AIVA to act as a Study & Career Advisor creating a 4-week Python learning roadmap for a non-technical marketing coordinator (max 4 hours/week). Require a week-by-week table, practical mini-projects, and a final note on what the learner should verify or practice independently. Execute it live with Gemini!',
      scenario:
        'Final Verification Test: Prove that you can combine clarity, context, role, audience, constraints, structured output, and responsible AI caveats in one production-grade prompt.',
      starterPrompt: '',
      expectedOutcome:
        'A complete prompt covering role, audience (marketing coordinator, non-technical), time constraint (4 weeks, max 4 hrs/week), table output with mini-projects, and responsible caveats/verification.',
      hints: [
        'Combine everything you learned: Role + Audience + Time Constraint + Week-by-week Table + Mini-projects + Responsible caveat/next steps.',
      ],
      xpReward: 120,
      bonusXp: 50,
      passingScore: 75,
      simulationEnabled: true,
      rubricVersion: 'v1.0',
      rubricCriteria: [
        {
          name: 'Task clarity',
          maxScore: 20,
          description: 'Clearly requests a 4-week Python learning roadmap.',
          required: true,
        },
        {
          name: 'Role & audience',
          maxScore: 20,
          description: 'Defines advisor role and non-technical marketing coordinator audience.',
          required: true,
        },
        {
          name: 'Constraints',
          maxScore: 20,
          description: 'Enforces the 4 hours/week budget and beginner-friendly scope.',
          required: true,
        },
        {
          name: 'Output format',
          maxScore: 20,
          description: 'Requests a week-by-week table with practical mini-projects.',
          required: true,
        },
        {
          name: 'Responsible AI / verification note',
          maxScore: 20,
          description: 'Asks for realistic expectations, limitations, or independent practice/verification guidance.',
          required: true,
        },
      ],
      outputRubric:
        'Check that the generated roadmap is 4 weeks long, respects the 4-hour/week limit, fits a marketing coordinator, uses a table with mini-projects, and avoids unrealistic promises.',
    },
  ];

  for (const ch of challenges) {
    await Challenge.findOneAndUpdate({ slug: ch.slug }, ch, { upsert: true, new: true });
  }

  if (options.seedDemoUsers) {
    const adminEmail = 'admin@promptquest.edu';
    const existingAdmin = await User.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const adminHash = await bcrypt.hash('AdminQuest2026!', 12);
      const admin = await User.create({
        email: adminEmail,
        passwordHash: adminHash,
        displayName: 'Lab Director',
        role: 'admin',
      });
      await initializeUserProgress(String(admin._id));
    }

    const traineeEmail = 'trainee@promptquest.edu';
    const existingTrainee = await User.findOne({ email: traineeEmail });
    if (!existingTrainee) {
      const traineeHash = await bcrypt.hash('TraineeQuest2026!', 12);
      const trainee = await User.create({
        email: traineeEmail,
        passwordHash: traineeHash,
        displayName: 'Alex Rivera',
        role: 'learner',
      });
      await initializeUserProgress(String(trainee._id));
    }
  }

  logger.info('Database seed completed (4 badges, 4 missions, 14 challenges)');
}
