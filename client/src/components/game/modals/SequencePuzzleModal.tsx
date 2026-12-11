import { useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, Layers, X } from 'lucide-react';
import { api } from '../../../services/api';
import { soundEngine } from '../../../game/soundEngine';

interface SequencePuzzleModalProps {
  title: string;
  objectiveId: string;
  onClose: () => void;
  onCompleted: () => void;
}

const INITIAL_STAGES = [
  { id: 'output', label: 'Output Format', desc: 'Define structure (table, JSON, sections).' },
  { id: 'instruction', label: 'Clear Instruction', desc: 'State the exact task to perform.' },
  { id: 'context', label: 'Context & Data', desc: 'Provide background facts and source data.' },
  { id: 'constraints', label: 'Constraints & Guardrails', desc: 'Set limits, tone, and anti-hallucination rules.' },
  { id: 'role', label: 'Role & Audience', desc: 'Set AI expertise and who will read the output.' },
];

const EXPECTED_ORDER = ['context', 'role', 'instruction', 'constraints', 'output'];

export function SequencePuzzleModal({
  title,
  objectiveId,
  onClose,
  onCompleted,
}: SequencePuzzleModalProps) {
  const [stages, setStages] = useState(INITIAL_STAGES);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= stages.length) return;
    const copy = [...stages];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setStages(copy);
    setStatus(null);
  };

  const handleActivate = async () => {
    const currentOrder = stages.map((s) => s.id);
    const matches = currentOrder.every((id, i) => id === EXPECTED_ORDER[i]);
    if (!matches) {
      soundEngine.playError();
      setStatus({
        ok: false,
        msg: 'Pipeline misaligned! Optimal sequence: Context → Role → Instruction → Constraints → Output Format.',
      });
      return;
    }

    setSaving(true);
    try {
      await api.post('/game/checkpoint', { completedObjective: objectiveId });
      soundEngine.playMachineActivate();
      setStatus({
        ok: true,
        msg: 'Pipeline Sequencer Online! AIVA’s processing stages are now synchronized.',
      });
      onCompleted();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-slate-700 bg-[#0B1220] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-teal-400" />
            <h2 className="text-base font-bold text-white">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sequence puzzle"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs sm:text-sm text-slate-300">
            Reconstruct AIVA’s prompt-processing pipeline from ground-truth{' '}
            <strong className="text-teal-300">Context</strong> down to{' '}
            <strong className="text-cyan-300">Output Format</strong>.
          </p>

          <div className="space-y-2">
            {stages.map((st, idx) => (
              <div
                key={st.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-teal-400 font-bold">0{idx + 1}</span>
                  <div>
                    <p className="text-xs sm:text-sm font-semibold text-white">{st.label}</p>
                    <p className="text-[11px] text-slate-400">{st.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => move(idx, -1)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    aria-label={`Move ${st.label} up`}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === stages.length - 1}
                    onClick={() => move(idx, 1)}
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    aria-label={`Move ${st.label} down`}
                  >
                    <ArrowDown size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {status && (
            <div
              className={`rounded-xl border p-3 text-xs sm:text-sm flex items-center gap-2 ${
                status.ok
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              }`}
            >
              {status.ok && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}
              <span>{status.msg}</span>
            </div>
          )}

          <div className="flex justify-end pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={saving}
              onClick={handleActivate}
              className="rounded-xl bg-teal-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-50"
            >
              {saving ? 'Synchronizing...' : 'Activate Pipeline'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
