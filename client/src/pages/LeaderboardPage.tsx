import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { api } from '../services/api';
import { LeaderboardEntry } from '../types';

export function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ leaderboard: LeaderboardEntry[] }>('/leaderboard')
      .then((res) => setEntries(res.leaderboard))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Trophy size={22} className="text-teal-700" />
            Lab Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rankings based on server-verified XP and completed rescue missions.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-3 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-10 rounded bg-slate-100" />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No trainees ranked yet. Complete a challenge to appear on the leaderboard!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Rank</th>
                    <th className="px-5 py-3 font-semibold">Trainee</th>
                    <th className="px-5 py-3 font-semibold">Level</th>
                    <th className="px-5 py-3 font-semibold">Missions</th>
                    <th className="px-5 py-3 font-semibold text-right">Total XP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((row) => (
                    <tr
                      key={`${row.rank}-${row.displayName}`}
                      className={row.isCurrentUser ? 'bg-teal-50/50' : ''}
                    >
                      <td className="px-5 py-3.5 font-semibold text-slate-700">#{row.rank}</td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {row.displayName}
                        {row.isCurrentUser && (
                          <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                            You
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">Level {row.level}</td>
                      <td className="px-5 py-3.5 text-slate-600">{row.missionsCompleted} / 4</td>
                      <td className="px-5 py-3.5 text-right font-bold text-teal-700">
                        {row.totalXp} XP
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
