import { useState } from 'react';
import { CheckCircle2, Cpu, RotateCcw, X, Zap } from 'lucide-react';
import { api } from '../../../services/api';
import { soundEngine } from '../../../game/soundEngine';

interface CircuitPuzzleModalProps {
  title: string;
  onClose: () => void;
  onCompleted: () => void;
}

const NODES = [
  { id: 'ai', label: 'Artificial Intelligence (AI)' },
  { id: 'genai', label: 'Generative AI' },
  { id: 'llm', label: 'Large Language Model (LLM)' },
  { id: 'prompt', label: 'Prompt' },
];

const SOCKETS = [
  {
    id: 'llm',
    desc: 'Trained on massive text datasets to understand context and generate language.',
  },
  {
    id: 'prompt',
    desc: 'The structured instruction a user gives an AI system to guide its response.',
  },
  {
    id: 'ai',
    desc: 'Broad computer science field building systems for human-like intelligence.',
  },
  {
    id: 'genai',
    desc: 'Subset of AI that creates new text, images, code, or audio from patterns.',
  },
];

const WIRE_COLORS = ['bg-teal-400', 'bg-cyan-400', 'bg-emerald-400', 'bg-sky-400'];

export function CircuitPuzzleModal({ title, onClose, onCompleted }: CircuitPuzzleModalProps) {
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const [wires, setWires] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSocketClick = (socketId: string) => {
    if (!activeNode) return;
    soundEngine.playTerminalOpen();
    setWires((prev) => ({ ...prev, [activeNode]: socketId }));
    setActiveNode(null);
    setFeedback(null);
  };

  const handleVerify = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await api.post<{
        attempt: { status: string; score: number };
        evaluation: { feedback: string };
      }>('/challenges/m1-match-ai-concepts/submit', {
        submittedMatches: wires,
        hintsUsed: 0,
      });

      if (res.attempt.status === 'passed') {
        await api.post('/game/checkpoint', { completedObjective: 's1_circuit_calibrated' });
        soundEngine.playMachineActivate();
        setFeedback({ ok: true, text: res.evaluation.feedback });
        onCompleted();
      } else {
        soundEngine.playError();
        setFeedback({ ok: false, text: res.evaluation.feedback });
      }
    } catch (err) {
      soundEngine.playError();
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Circuit check failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const connectedCount = Object.keys(wires).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-3xl rounded-2xl border border-slate-700 bg-[#0B1220] text-slate-100 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Cpu size={18} className="text-teal-400" />
            <h2 className="text-base font-bold text-white">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close circuit puzzle"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-xs sm:text-sm text-slate-300">
            Select a <strong className="text-teal-300">Core Node</strong> on the left, then click
            its matching <strong className="text-cyan-300">System Socket</strong> on the right to
            route power through AIVA’s glossary circuit.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-slate-400">1. Core Nodes</span>
              {NODES.map((node, idx) => {
                const isSelected = activeNode === node.id;
                const isWired = Boolean(wires[node.id]);
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setActiveNode(node.id)}
                    className={`w-full text-left rounded-xl border p-3.5 text-xs sm:text-sm font-medium transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-teal-400 bg-teal-950/50 text-white ring-2 ring-teal-400/40'
                        : isWired
                          ? 'border-emerald-500/50 bg-slate-900 text-emerald-200'
                          : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span>{node.label}</span>
                    {isWired && (
                      <span className={`h-2.5 w-2.5 rounded-full ${WIRE_COLORS[idx % 4]}`} />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <span className="text-[11px] font-mono uppercase text-slate-400">
                2. System Sockets
              </span>
              {SOCKETS.map((sock) => {
                const wiredNodeId = Object.keys(wires).find((k) => wires[k] === sock.id);
                const wiredNodeIdx = NODES.findIndex((n) => n.id === wiredNodeId);
                return (
                  <button
                    key={sock.id}
                    type="button"
                    onClick={() => handleSocketClick(sock.id)}
                    className={`w-full text-left rounded-xl border p-3 text-xs transition-all flex items-start justify-between gap-2 ${
                      activeNode
                        ? 'border-cyan-500/50 bg-slate-900 hover:bg-cyan-950/40 cursor-pointer'
                        : wiredNodeId
                          ? 'border-emerald-500/40 bg-slate-900/90'
                          : 'border-slate-800 bg-slate-900/50'
                    }`}
                  >
                    <span className="text-slate-300 leading-relaxed">{sock.desc}</span>
                    {wiredNodeId && (
                      <span
                        className={`shrink-0 mt-1 h-2.5 w-2.5 rounded-full ${
                          WIRE_COLORS[wiredNodeIdx % 4]
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border p-3.5 text-xs sm:text-sm flex items-center gap-2 ${
                feedback.ok
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-200'
              }`}
            >
              {feedback.ok && <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />}
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                setWires({});
                setActiveNode(null);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw size={13} />
              Reset Wires
            </button>

            <button
              type="button"
              disabled={connectedCount < 4 || submitting}
              onClick={handleVerify}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-teal-500 disabled:opacity-50"
            >
              <Zap size={15} />
              {submitting ? 'Energizing...' : `Energize Circuit (${connectedCount}/4)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
