import { useEffect, useState } from 'react';
import { BarChart3, Cpu, RefreshCw, ShieldAlert } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { api } from '../services/api';

interface AdminOverview {
  learners: {
    totalLearners: number;
    activeLearners: number;
    totalAttempts: number;
    averagePromptScore: number;
  };
  missionStats: {
    slug: string;
    order: number;
    title: string;
    xpReward: number;
    completedCount: number;
    inProgressCount: number;
  }[];
  challenges: {
    slug: string;
    title: string;
    type: string;
    xpReward: number;
    passingScore: number;
    simulationEnabled: boolean;
    rubricVersion: string;
  }[];
  commonWeaknesses: { weakness: string; count: number }[];
  gemini: {
    config: {
      model: string;
      mockMode: boolean;
      maxRequestsPerMinute: number;
      maxTokensPerMinute: number;
      maxDailyRequests: number;
      maxConcurrentRequests: number;
      maxOutputTokens: number;
    };
    usage: {
      totalRequests: number;
      dailyRequests: number;
      cacheHits: number;
      cacheHitRatePercent: number;
      rateLimited429: number;
      errors5xx: number;
      estimatedTokens: number;
      actualInputTokens: number;
      actualOutputTokens: number;
      avgLatencyMs: number;
      byModel: { model: string; count: number }[];
    };
    rateLimiter: {
      mode: string;
      minuteRequestsUsed: number;
      dailyRequestsUsed: number;
    };
    queue: { activeCount: number; queueLength: number; inFlightCount: number };
    circuitBreaker: { state: string; failureCount: number };
  };
}

export function AdminPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rpmInput, setRpmInput] = useState(15);
  const [dailyInput, setDailyInput] = useState(500);

  const loadOverview = () => {
    setLoading(true);
    api
      .get<AdminOverview>('/admin/overview')
      .then((res) => {
        setData(res);
        setRpmInput(res.gemini.config.maxRequestsPerMinute);
        setDailyInput(res.gemini.config.maxDailyRequests);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleSaveBudgets = async () => {
    setSaving(true);
    try {
      await api.patch('/admin/config', {
        maxRequestsPerMinute: Number(rpmInput),
        maxDailyRequests: Number(dailyInput),
      });
      loadOverview();
    } finally {
      setSaving(false);
    }
  };

  const toggleSimulation = async (slug: string, current: boolean) => {
    await api.patch(`/admin/challenges/${slug}`, { simulationEnabled: !current });
    loadOverview();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 size={22} className="text-teal-700" />
              Admin Lab &amp; Gemini Telemetry
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor learner outcomes, Gemini quota budgets, caching, and circuit-breaker health.
            </p>
          </div>
          <button
            type="button"
            onClick={loadOverview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {loading || !data ? (
          <div className="h-64 rounded-xl bg-slate-200/70 animate-pulse" />
        ) : (
          <>
            {/* Learner Metrics */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs text-slate-500">Total Learners</span>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {data.learners.totalLearners}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs text-slate-500">Active Learners (7d)</span>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {data.learners.activeLearners}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs text-slate-500">Total Attempts</span>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {data.learners.totalAttempts}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <span className="text-xs text-slate-500">Average Prompt Score</span>
                <p className="mt-1 text-2xl font-bold text-teal-700">
                  {data.learners.averagePromptScore}%
                </p>
              </div>
            </section>

            {/* Gemini Usage & Rate Limit Health */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Cpu size={18} className="text-teal-700" />
                  Gemini API Usage &amp; Health ({data.gemini.config.model})
                </h2>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                  Limiter: {data.gemini.rateLimiter.mode} • Circuit:{' '}
                  {data.gemini.circuitBreaker.state}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6 text-sm">
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">Total Requests</span>
                  <p className="font-bold text-slate-900">{data.gemini.usage.totalRequests}</p>
                </div>
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">Daily Requests</span>
                  <p className="font-bold text-slate-900">{data.gemini.usage.dailyRequests}</p>
                </div>
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">Cache Hit Rate</span>
                  <p className="font-bold text-emerald-700">
                    {data.gemini.usage.cacheHitRatePercent}%
                  </p>
                </div>
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">429 Rate Limits</span>
                  <p className="font-bold text-amber-700">{data.gemini.usage.rateLimited429}</p>
                </div>
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">5xx Errors</span>
                  <p className="font-bold text-rose-700">{data.gemini.usage.errors5xx}</p>
                </div>
                <div className="rounded-lg bg-[#FAF9F6] p-3 border border-slate-200">
                  <span className="text-xs text-slate-500">Queue / Active</span>
                  <p className="font-bold text-slate-900">
                    {data.gemini.queue.queueLength} / {data.gemini.queue.activeCount}
                  </p>
                </div>
              </div>

              {/* Conservative Budget Controls */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-end gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Max Requests / Min
                  </label>
                  <input
                    type="number"
                    value={rpmInput}
                    onChange={(e) => setRpmInput(Number(e.target.value))}
                    className="mt-1 w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Max Daily Requests
                  </label>
                  <input
                    type="number"
                    value={dailyInput}
                    onChange={(e) => setDailyInput(Number(e.target.value))}
                    className="mt-1 w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveBudgets}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Update Budgets'}
                </button>
              </div>
            </section>

            {/* Mission Stats & Common Weaknesses */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900">Mission Completion</h2>
                <div className="mt-4 space-y-3">
                  {data.missionStats.map((m) => (
                    <div
                      key={m.slug}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-[#FAF9F6] px-4 py-2.5 text-sm"
                    >
                      <span className="font-medium text-slate-800">
                        M{m.order}: {m.title}
                      </span>
                      <span className="text-xs text-slate-600">
                        {m.completedCount} completed • {m.inProgressCount} in progress
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldAlert size={16} className="text-amber-600" />
                  Common Prompt Weaknesses
                </h2>
                {data.commonWeaknesses.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No evaluation data recorded yet.</p>
                ) : (
                  <ul className="mt-4 space-y-2 text-sm">
                    {data.commonWeaknesses.map((w, i) => (
                      <li key={i} className="flex items-center justify-between gap-2">
                        <span className="text-slate-700 truncate">{w.weakness}</span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {w.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Challenge Controls */}
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="text-base font-bold text-slate-900">Challenge Configuration</h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Challenge</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4">Rubric</th>
                      <th className="py-2 pr-4">XP</th>
                      <th className="py-2">Simulation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.challenges.map((ch) => (
                      <tr key={ch.slug}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{ch.title}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{ch.type}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{ch.rubricVersion}</td>
                        <td className="py-2.5 pr-4 text-slate-600">{ch.xpReward}</td>
                        <td className="py-2.5">
                          {ch.type === 'prompt_simulation' ? (
                            <button
                              type="button"
                              onClick={() => toggleSimulation(ch.slug, ch.simulationEnabled)}
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                ch.simulationEnabled
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {ch.simulationEnabled ? 'Enabled' : 'Disabled'}
                            </button>
                          ) : (
                            <span className="text-slate-400">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
