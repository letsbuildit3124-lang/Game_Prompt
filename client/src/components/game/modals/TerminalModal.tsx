import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Send,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import { ApiError, api } from '../../../services/api';
import { soundEngine } from '../../../game/soundEngine';
import { ChallengeAttempt, ChallengeDetail, EvaluationResult } from '../../../types';
import { PromptAssemblyWorkbench } from '../PromptAssemblyWorkbench';
import { PromptDetectiveBoard } from '../PromptDetectiveBoard';

interface TerminalModalProps {
  mode: 'terminal' | 'workbench' | 'detective';
  challengeSlug: string;
  title: string;
  onClose: () => void;
  onChallengeCompleted: () => void;
}

interface ChallengeResponse {
  mission: { slug: string; order: number; title: string };
  challenge: ChallengeDetail;
  attempts: ChallengeAttempt[];
}

interface SubmitResponse {
  attempt: ChallengeAttempt;
  evaluation: EvaluationResult;
  progression: {
    xpAwarded: number;
    missionCompletedNow: boolean;
    badgeAwarded?: { slug: string; name: string };
    certificateIssued?: { certificateId: string };
  };
}

export function TerminalModal({
  mode,
  challengeSlug,
  title,
  onClose,
  onChallengeCompleted,
}: TerminalModalProps) {
  const [data, setData] = useState<ChallengeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [promptText, setPromptText] = useState('');
  const [selectedActionId, setSelectedActionId] = useState('');
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResponse | null>(null);
  const [autoCloseSeconds, setAutoCloseSeconds] = useState<number | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const draftKey = `pq_draft_${challengeSlug}`;

  useEffect(() => {
    setLoading(true);
    setError(null);
    setResult(null);
    api
      .get<ChallengeResponse>(`/challenges/${challengeSlug}`)
      .then((res) => {
        setData(res);
        const saved = localStorage.getItem(draftKey);
        if (saved !== null) setPromptText(saved);
        else if (res.attempts[0]?.submittedPrompt) setPromptText(res.attempts[0].submittedPrompt);
        else setPromptText(res.challenge.starterPrompt ?? '');
      })
      .catch((err) => setError(err.message || 'Failed to load terminal'))
      .finally(() => setLoading(false));
  }, [challengeSlug, draftKey]);

  const handlePromptChange = (val: string) => {
    setPromptText(val);
    localStorage.setItem(draftKey, val);
  };

  const handleSubmit = async () => {
    if (!data || submitting) return;
    setError(null);
    setSubmitting(true);

    const isPrompt =
      data.challenge.type === 'prompt_writing' || data.challenge.type === 'prompt_simulation';

    try {
      const res = await api.post<SubmitResponse>(`/challenges/${challengeSlug}/submit`, {
        submittedPrompt: isPrompt ? promptText : undefined,
        selectedOptionId: !isPrompt ? selectedActionId : undefined,
        hintsUsed: hintsRevealed,
        idempotencyKey: `${challengeSlug}:${Date.now()}:${promptText.length}:${selectedActionId}`,
      });

      setResult(res);
      setAutoCloseSeconds(5);
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      if (res.attempt.status === 'passed') {
        if (res.progression.missionCompletedNow) soundEngine.playMissionComplete();
        else soundEngine.playSuccess();
        onChallengeCompleted();
      } else {
        soundEngine.playError();
      }
    } catch (err) {
      soundEngine.playError();
      setError(
        err instanceof ApiError
          ? err.message
          : 'Evaluation request failed. Your prompt is preserved.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (autoCloseSeconds === null) return;
    if (autoCloseSeconds <= 0) {
      onClose();
      return;
    }
    const timer = setTimeout(() => {
      setAutoCloseSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(timer);
  }, [autoCloseSeconds, onClose]);

  const isPromptType =
    data?.challenge.type === 'prompt_writing' || data?.challenge.type === 'prompt_simulation';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-white text-slate-900 shadow-2xl overflow-hidden">
        {/* Terminal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#0B1220] px-5 py-3.5 text-white shrink-0">
          <div className="flex items-center gap-2.5">
            <Terminal size={17} className="text-teal-400" />
            <h2 className="text-sm sm:text-base font-bold">{title}</h2>
            {data?.challenge.simulationEnabled && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-teal-500/15 border border-teal-500/30 px-2.5 py-0.5 text-[10px] font-mono text-teal-300">
                <Sparkles size={11} /> LIVE GEMINI
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terminal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="h-48 rounded-xl bg-slate-100 animate-pulse" />
          ) : !data ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {error || 'Terminal offline.'}
            </div>
          ) : (
            <>
              <p className="text-sm text-slate-700 leading-relaxed">
                {data.challenge.instructions}
              </p>

              {/* Diagnostic Report or Scenario */}
              {data.challenge.diagnosticReport ? (
                <div className="rounded-xl border border-slate-800 bg-[#0F172A] text-slate-100 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle size={14} />
                      {data.challenge.diagnosticReport.brokenModule}
                    </span>
                    <span className="text-rose-400">
                      {data.challenge.diagnosticReport.systemError}
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                      <span className="text-[10px] font-mono text-slate-400">WEAK PROMPT</span>
                      <p className="mt-1 font-mono text-rose-300">
                        “{data.challenge.diagnosticReport.weakPrompt}”
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2.5 border border-slate-800">
                      <span className="text-[10px] font-mono text-slate-400">BROKEN OUTPUT</span>
                      <p className="mt-1 text-slate-300 line-clamp-3">
                        {data.challenge.diagnosticReport.weakResponse}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-3.5 text-xs sm:text-sm text-slate-800 whitespace-pre-line">
                  {data.challenge.scenario}
                </div>
              )}

              {/* Hints */}
              {data.challenge.hints.length > 0 && (
                <div>
                  <button
                    type="button"
                    disabled={hintsRevealed >= data.challenge.hints.length}
                    onClick={() => setHintsRevealed((h) => h + 1)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800 disabled:text-slate-400"
                  >
                    <Lightbulb size={14} />
                    {hintsRevealed === 0
                      ? 'Request AIVA Diagnostic Hint'
                      : hintsRevealed < data.challenge.hints.length
                        ? `Next Hint (${hintsRevealed}/${data.challenge.hints.length})`
                        : 'All hints shown'}
                  </button>
                  {hintsRevealed > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {data.challenge.hints.slice(0, hintsRevealed).map((h, i) => (
                        <div
                          key={i}
                          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900"
                        >
                          <strong>Hint {i + 1}:</strong> {h}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Interactive Input Area */}
              {mode === 'detective' && data.challenge.detectiveClues?.length ? (
                <PromptDetectiveBoard
                  clues={data.challenge.detectiveClues}
                  selectedClaimId={selectedActionId}
                  onSelectClaim={setSelectedActionId}
                />
              ) : mode === 'workbench' && data.challenge.assemblyBlocks?.length ? (
                <PromptAssemblyWorkbench
                  blocks={data.challenge.assemblyBlocks}
                  value={promptText}
                  onChangePrompt={handlePromptChange}
                />
              ) : !isPromptType ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-mono uppercase text-slate-500 font-semibold">
                    Select Engineering Action
                  </p>
                  {(data.challenge.decisionBranches?.length
                    ? data.challenge.decisionBranches.map((b) => ({
                        id: b.id,
                        text: b.actionLabel,
                      }))
                    : data.challenge.options ?? []
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedActionId(opt.id)}
                      className={`w-full text-left rounded-xl border p-3.5 text-xs sm:text-sm transition-all ${
                        selectedActionId === opt.id
                          ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600 font-medium'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      {opt.text}
                    </button>
                  ))}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="modal-prompt-editor" className="text-xs font-semibold text-slate-700">
                      Prompt Input
                    </label>
                    <span className="text-xs font-mono text-slate-500">
                      {promptText.length} / 3000
                    </span>
                  </div>
                  <textarea
                    id="modal-prompt-editor"
                    rows={6}
                    value={promptText}
                    onChange={(e) => handlePromptChange(e.target.value)}
                    placeholder="Write your prompt for AIVA..."
                    className="font-mono w-full rounded-xl border border-slate-300 bg-[#FAF9F6] p-3.5 text-xs sm:text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-center gap-2">
                  <AlertCircle size={15} />
                  <span>{error}</span>
                </div>
              )}

              {/* Results */}
              {result && (
                <div ref={resultRef} className="space-y-4 border-t border-slate-200 pt-4">
                  <div
                    className={`rounded-xl border p-3.5 flex flex-wrap items-center justify-between gap-2 ${
                      result.attempt.status === 'passed'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                      <CheckCircle2 size={17} />
                      <span>
                        Score: {result.evaluation.score}% ({result.evaluation.verdict})
                        {result.progression.xpAwarded > 0 &&
                          ` • +${result.progression.xpAwarded} XP`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {autoCloseSeconds !== null && (
                        <span className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-3 py-1 text-[11px] font-mono text-teal-300">
                          Returning to lab in {autoCloseSeconds}s
                          <button
                            type="button"
                            onClick={() => setAutoCloseSeconds(null)}
                            className="underline text-slate-300 hover:text-white"
                          >
                            Stay
                          </button>
                        </span>
                      )}
                      {result.progression.badgeAwarded && (
                        <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Badge: {result.progression.badgeAwarded.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700">{result.evaluation.feedback}</p>

                  {result.evaluation.simulatedOutput && (
                    <div className="rounded-xl border border-slate-800 bg-[#0F172A] text-slate-100 p-4">
                      <div className="flex items-center justify-between text-xs font-mono text-teal-400 mb-2">
                        <span className="flex items-center gap-1.5">
                          <Bot size={14} /> AIVA Simulated Output
                        </span>
                        <span>{result.evaluation.geminiModel}</span>
                      </div>
                      <div className="whitespace-pre-wrap text-xs text-slate-200 max-h-56 overflow-y-auto">
                        {result.evaluation.simulatedOutput}
                      </div>
                    </div>
                  )}

                  {result.evaluation.outputEvaluation && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5 text-xs text-slate-700">
                      <strong className="text-blue-900">
                        Output Quality ({result.evaluation.outputEvaluation.score}/100):
                      </strong>{' '}
                      {result.evaluation.outputEvaluation.accuracyNotes}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-5 py-3.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            {result?.attempt.status === 'passed' ? 'Return to Lab' : 'Close'}
          </button>

          <button
            type="button"
            disabled={submitting || loading || !data}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Send size={14} />
                {data?.challenge.simulationEnabled ? 'Run Simulation' : 'Execute & Verify'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
