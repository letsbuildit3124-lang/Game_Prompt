import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Printer, ShieldCheck } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { api } from '../services/api';
import { Certificate } from '../types';

export function CertificatePage() {
  const [cert, setCert] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ certificate: Certificate | null }>('/certificates/me')
      .then((res) => setCert(res.certificate))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      {loading ? (
        <div className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
      ) : !cert ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center max-w-xl mx-auto">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <Award size={24} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">Certificate Locked</h1>
          <p className="mt-2 text-sm text-slate-600">
            Complete all four missions to earn your{' '}
            <strong>Certified Prompt Engineer</strong> credential.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Continue Training
          </Link>
        </div>
      ) : (
        <div className="space-y-6 max-w-3xl mx-auto">
          <div className="no-print flex items-center justify-between">
            <h1 className="text-xl font-bold text-slate-900">Your Official Certificate</h1>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer size={16} />
              Print / Save PDF
            </button>
          </div>

          <div className="rounded-2xl border-2 border-slate-300 bg-white p-8 sm:p-12 shadow-sm text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 border border-teal-200">
              <ShieldCheck size={28} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
              Certificate of Completion
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">
              {cert.courseTitle}
            </h2>

            <p className="mt-6 text-sm text-slate-600">This certifies that</p>
            <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">
              {cert.learnerDisplayName}
            </p>

            <p className="mt-5 text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
              has successfully completed all four Prompt Engineering rescue missions, demonstrating
              mastery in prompt design, live AI simulation, output evaluation, and responsible AI
              verification, earning the title of{' '}
              <strong className="text-slate-900">{cert.achievementTitle}</strong>.
            </p>

            <div className="mt-8 pt-6 border-t border-slate-200 grid gap-4 sm:grid-cols-3 text-xs text-slate-600">
              <div>
                <span className="block font-semibold text-slate-900">Completion Date</span>
                <span>{new Date(cert.issuedAt).toLocaleDateString()}</span>
              </div>
              <div>
                <span className="block font-semibold text-slate-900">Total XP Earned</span>
                <span>{cert.totalXpAtIssue} XP</span>
              </div>
              <div>
                <span className="block font-semibold text-slate-900">Certificate ID</span>
                <span className="font-mono">{cert.certificateId}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
