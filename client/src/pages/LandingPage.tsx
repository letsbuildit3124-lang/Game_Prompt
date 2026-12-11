import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Compass,
  FlaskConical,
  Layers,
  ShieldCheck,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../store/AuthContext';

interface MissionPreview {
  slug: string;
  order: number;
  weekLabel: string;
  title: string;
  subtitle: string;
  difficulty: string;
  estimatedMinutes: number;
  xpReward: number;
}

const FALLBACK_PREVIEWS: MissionPreview[] = [
  {
    slug: 'decode-the-ai',
    order: 1,
    weekLabel: 'Week 1 – Fundamentals',
    title: 'Decode the AI',
    subtitle: 'Restore AIVA’s foundational understanding of AI and clear instructions',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    xpReward: 100,
  },
  {
    slug: 'the-prompt-repair-shop',
    order: 2,
    weekLabel: 'Week 2 – Prompt Components',
    title: 'The Prompt Repair Shop',
    subtitle: 'Rebuild broken prompts using the six core prompt components',
    difficulty: 'Intermediate',
    estimatedMinutes: 18,
    xpReward: 200,
  },
  {
    slug: 'the-prompt-arena',
    order: 3,
    weekLabel: 'Week 3 – Prompting Techniques',
    title: 'The Prompt Arena',
    subtitle: 'Select and apply zero-shot, few-shot, role-based, and structured prompting',
    difficulty: 'Advanced',
    estimatedMinutes: 22,
    xpReward: 300,
  },
  {
    slug: 'the-ai-final-boss',
    order: 4,
    weekLabel: 'Week 4 – Evaluation & Responsible AI',
    title: 'The AI Final Boss',
    subtitle: 'Evaluate AI outputs, catch hallucinations, and apply human verification',
    difficulty: 'Mastery',
    estimatedMinutes: 25,
    xpReward: 400,
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const [previews, setPreviews] = useState<MissionPreview[]>(FALLBACK_PREVIEWS);

  useEffect(() => {
    api
      .get<{ missions: MissionPreview[] }>('/missions/preview')
      .then((res) => {
        if (res.missions?.length) setPreviews(res.missions);
      })
      .catch(() => {
        // Keep fallback previews gracefully
      });
  }, []);

  const missionIcons = [Compass, Layers, Target, ShieldCheck];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Bot size={20} />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900">
                PROMPT QUEST
              </span>
              <span className="block text-[11px] font-medium text-slate-500 -mt-0.5">
                The AI Rescue Mission
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Go to Dashboard
                <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?mode=login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth?mode=register"
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
                >
                  Start Mission
                  <ArrowRight size={16} />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
              <FlaskConical size={14} />
              AI Research Laboratory Training Program
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl leading-[1.15]">
              PROMPT QUEST
              <span className="block text-teal-700 mt-1">The AI Rescue Mission</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed">
              Our lab’s AI assistant, <strong className="font-semibold text-slate-900">AIVA</strong>,
              is producing incomplete and unreliable answers because users are sending poorly
              structured prompts. Enter the lab as a{' '}
              <strong className="font-semibold text-slate-900">Prompt Engineer Trainee</strong> and
              complete four progressive missions to restore AIVA’s reliability.
            </p>
            <p className="mt-3 text-sm font-medium text-slate-700 italic">
              “Don’t just write a prompt. Prove that your prompt works.”
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/dashboard' : '/auth?mode=register'}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                Start Mission
                <ArrowRight size={17} />
              </Link>
              <a
                href="#missions"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Explore Curriculum
              </a>
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section className="border-y border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-lg font-semibold text-slate-900">How the Lab Works</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Step 1
                </span>
                <h3 className="mt-1.5 font-semibold text-slate-900">Learn Core Principles</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Master task clarity, context, role, constraints, output format, and responsible AI
                  verification—without unnecessary fluff.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Step 2
                </span>
                <h3 className="mt-1.5 font-semibold text-slate-900">Write &amp; Simulate Prompts</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Craft prompts for real-world scenarios and test them live against Gemini to see
                  what your prompt actually produces.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-5">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                  Step 3
                </span>
                <h3 className="mt-1.5 font-semibold text-slate-900">Get Semantic Feedback</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Receive rubric-based scores, strengths, and actionable refinements—multiple valid
                  wordings are recognized and rewarded.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Mission Previews */}
        <section id="missions" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Four Progressive Missions</h2>
              <p className="mt-1 text-sm text-slate-600">
                Aligned with the four-week Prompt Engineering curriculum.
              </p>
            </div>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {previews.map((m, idx) => {
              const Icon = missionIcons[idx % missionIcons.length];
              return (
                <div
                  key={m.slug}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-teal-700">{m.weekLabel}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {m.difficulty}
                      </span>
                    </div>
                    <div className="mt-3 flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-100">
                        <Icon size={20} />
                      </div>
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          Mission {m.order}: {m.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-600">{m.subtitle}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>~{m.estimatedMinutes} min</span>
                    <span className="font-semibold text-slate-700">+{m.xpReward} XP</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Learning Outcomes */}
        <section className="border-t border-slate-200 bg-white py-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-center gap-2 text-teal-700 text-xs font-semibold uppercase tracking-wider">
              <Sparkles size={14} />
              Learning Outcomes
            </div>
            <h2 className="mt-2 text-xl font-bold text-slate-900">
              What You Will Master by Completing the Mission
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 text-sm text-slate-700">
              {[
                'Diagnose why vague prompts produce unreliable AI responses',
                'Structure prompts with clear tasks, context, roles, constraints, and formats',
                'Choose between zero-shot, few-shot, role-based, and structured prompting',
                'Spot AI hallucinations, refine weak prompts, and apply human verification',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-[#FAF9F6] py-6">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>PROMPT QUEST – The AI Rescue Mission</span>
          <span>Educational Prompt Engineering Platform</span>
        </div>
      </footer>
    </div>
  );
}
