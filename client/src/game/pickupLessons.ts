export interface PickupLesson {
  itemId: string;
  sectorLabel: string;
  title: string;
  summary: string;
  keyPoints: { label: string; detail: string }[];
  proTip: string;
  helpsWith: string;
}

export const PICKUP_LESSONS: Record<string, PickupLesson> = {
  s1_cell_1: {
    itemId: 's1_cell_1',
    sectorLabel: 'SECTOR 01 • DATA CELL 1/3',
    title: 'AI, Generative AI, LLMs & Prompts',
    summary:
      'Before repairing AIVA’s core circuit, understand how the four layers of modern AI fit together.',
    keyPoints: [
      {
        label: 'Artificial Intelligence (AI)',
        detail:
          'The broad field of computer science focused on building systems capable of tasks that normally require human intelligence.',
      },
      {
        label: 'Generative AI',
        detail:
          'A subset of AI that creates brand-new content—text, images, code, or audio—from learned patterns.',
      },
      {
        label: 'Large Language Model (LLM)',
        detail:
          'A Generative AI model trained on massive text datasets to understand context and predict coherent language.',
      },
      {
        label: 'Prompt',
        detail:
          'The structured instruction or input you give an AI system to guide its response.',
      },
    ],
    proTip:
      'A prompt is not a search keyword—it is a clear instruction telling the LLM what to produce.',
    helpsWith: 'AI Core Circuit Calibration',
  },

  s1_cell_2: {
    itemId: 's1_cell_2',
    sectorLabel: 'SECTOR 01 • DATA CELL 2/3',
    title: 'Why Vague Prompts Fail',
    summary:
      'When a prompt is too short or open-ended (like "Explain photosynthesis"), the AI has to guess what level, length, and style you want.',
    keyPoints: [
      {
        label: 'Specify the Action',
        detail: 'Use a clear verb: summarize, explain, compare, list, or draft.',
      },
      {
        label: 'Name the Audience',
        detail:
          'Explaining to a 10-year-old requires simple everyday analogies—very different from a university textbook.',
      },
      {
        label: 'Set a Structure',
        detail:
          'Asking for "3 simple steps" or "4 bullet points" keeps the response focused and readable.',
      },
    ],
    proTip:
      'Good prompts do not need to be long—they just need to remove guesswork.',
    helpsWith: 'Parser Log Diagnostics & Explanation Module Repair',
  },

  s1_cell_3: {
    itemId: 's1_cell_3',
    sectorLabel: 'SECTOR 01 • DATA CELL 3/3',
    title: 'Why Context Shapes Every Answer',
    summary:
      'Without background context, an AI defaults to generic corporate or textbook language.',
    keyPoints: [
      {
        label: 'Who & Where (Channel)',
        detail:
          'Tell the AI whether it is writing a 2-sentence SMS, a classroom handout, or a formal email.',
      },
      {
        label: 'Situation & Tone',
        detail:
          'Mentioning "a local running club" and "friendly, welcoming tone" immediately aligns vocabulary and length.',
      },
    ],
    proTip:
      'If AIVA’s answer feels too generic or off-tone, check what background context you left out.',
    helpsWith: 'Context Injection Node',
  },

  s2_product_brief: {
    itemId: 's2_product_brief',
    sectorLabel: 'SECTOR 02 • WORKSHOP MODULE 1/2',
    title: 'The 6 Building Blocks of Effective Prompts',
    summary:
      'Strong prompts combine only the components that matter for the task—never add irrelevant fluff.',
    keyPoints: [
      { label: 'Role', detail: 'Who the AI should act as (e.g., "Senior product copywriter").' },
      { label: 'Context', detail: 'Background facts about the product, project, or situation.' },
      { label: 'Instruction', detail: 'The exact task to perform (e.g., "Write a launch email").' },
      { label: 'Audience', detail: 'Who will read the output (e.g., "Busy daily commuters").' },
      { label: 'Constraints', detail: 'Limits on word count, tone, or what to avoid.' },
      { label: 'Output Format', detail: 'How to present it (e.g., "Subject line + 3 bullets" or "Table").' },
    ],
    proTip:
      'Skip irrelevant or contradictory blocks—high signal-to-noise makes AI outputs much sharper.',
    helpsWith: 'Prompt Assembly Machine',
  },

  s2_audience_shard: {
    itemId: 's2_audience_shard',
    sectorLabel: 'SECTOR 02 • WORKSHOP MODULE 2/2',
    title: 'Constraints & Structured Output Formats',
    summary:
      'The fastest way to turn a wall of text into a usable deliverable is by specifying constraints and output format.',
    keyPoints: [
      {
        label: 'Actionable Constraints',
        detail:
          'Give clear boundaries such as "7-day plan", "beginner-friendly", or "under 150 words".',
      },
      {
        label: 'Explicit Output Format',
        detail:
          'Request a table with exact columns (e.g., Day, Content Idea, Caption, Platform) so every item is consistent.',
      },
    ],
    proTip:
      'When testing in the Campaign Simulator, check both your prompt quality AND whether the generated output actually followed your table format.',
    helpsWith: 'Campaign Simulation Terminal',
  },

  s3_ex_frag_1: {
    itemId: 's3_ex_frag_1',
    sectorLabel: 'SECTOR 03 • ARENA FRAGMENT 1/2',
    title: 'Zero-Shot vs. Role-Based Prompting',
    summary:
      'Different scenarios call for different prompting techniques.',
    keyPoints: [
      {
        label: 'Zero-Shot Prompting',
        detail:
          'Asking the AI to perform a task directly with zero examples. Best for common, well-known tasks.',
      },
      {
        label: 'Role-Based Prompting',
        detail:
          'Assigning an expert persona (e.g., "Act as a patient high school biology tutor") plus behavioral rules (e.g., "Ask one guiding question at a time instead of giving away the answer").',
      },
    ],
    proTip:
      'Combining a Role with an interaction constraint prevents the AI from dumping a 5-page lecture.',
    helpsWith: 'Chamber A (Role-Based) & Strategy Matrix',
  },

  s3_ex_frag_2: {
    itemId: 's3_ex_frag_2',
    sectorLabel: 'SECTOR 03 • ARENA FRAGMENT 2/2',
    title: 'Few-Shot & Structured Prompting',
    summary:
      'When you need custom labels or strict business analysis, show examples or use labeled sections.',
    keyPoints: [
      {
        label: 'Few-Shot Prompting',
        detail:
          'Provide 2–3 consistent Input → Output examples (e.g., Review -> Sentiment | Topic) so the AI mirrors your exact taxonomy.',
      },
      {
        label: 'Structured Prompting',
        detail:
          'Organize data and instructions into clear sections (### Data, ### Required Sections) and supply real numbers so the AI does not invent them.',
      },
    ],
    proTip:
      'Always include the exact source numbers in business analysis prompts so AIVA calculates from real data.',
    helpsWith: 'Chamber B (Few-Shot) & Chamber C (Structured Analysis)',
  },

  s4_shard_1: {
    itemId: 's4_shard_1',
    sectorLabel: 'SECTOR 04 • QUALITY SHARD 1/2',
    title: 'Detecting & Preventing AI Hallucinations',
    summary:
      'AI models can generate confident-sounding but completely fabricated facts, dates, or statistics.',
    keyPoints: [
      {
        label: 'Spot Red Flags',
        detail:
          'Watch out for suspiciously specific percentages, future/impossible dates, or nonexistent institutions.',
      },
      {
        label: 'Grounding Guardrails',
        detail:
          'Explicitly instruct the AI: "Do not invent statistics or citations. If verified figures are unavailable, state that clearly."',
      },
    ],
    proTip:
      'Permission to say "I cannot verify this" is one of the strongest anti-hallucination constraints you can write.',
    helpsWith: 'AI Investigation Desk & Grounding Debugger',
  },

  s4_shard_2: {
    itemId: 's4_shard_2',
    sectorLabel: 'SECTOR 04 • QUALITY SHARD 2/2',
    title: 'Human Verification & Pipeline Order',
    summary:
      'Responsible AI means knowing when human review is mandatory and structuring prompts in logical order.',
    keyPoints: [
      {
        label: 'High-Stakes Human Gate',
        detail:
          'Medical, legal, financial, and safety-critical outputs must ALWAYS be verified by qualified humans before use.',
      },
      {
        label: 'Optimal Prompt Pipeline',
        detail:
          'Follow the clean sequence: Context → Role → Instruction → Constraints → Output Format.',
      },
    ],
    proTip:
      'Remember that sequence for the Pipeline Sequencer before activating AIVA Core!',
    helpsWith: 'Human Verification Gate, Pipeline Sequencer & AIVA Core',
  },
};
