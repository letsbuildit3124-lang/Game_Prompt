import { BookOpen, CheckCircle2, Sparkles, X } from 'lucide-react';
import { PickupLesson } from '../../../game/pickupLessons';

interface PickupLessonModalProps {
  lesson: PickupLesson;
  onClose: () => void;
}

export function PickupLessonModal({ lesson, onClose }: PickupLessonModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl rounded-2xl border border-teal-500/40 bg-[#0B1220] text-slate-100 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300">
              <BookOpen size={16} />
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-teal-400">
                {lesson.sectorLabel} • MODULE RECOVERED
              </span>
              <h2 className="text-sm sm:text-base font-bold text-white">{lesson.title}</h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lesson"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Lesson Content */}
        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{lesson.summary}</p>

          <div className="space-y-2.5">
            {lesson.keyPoints.map((kp) => (
              <div
                key={kp.label}
                className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5"
              >
                <p className="text-xs font-semibold text-teal-300 flex items-center gap-1.5">
                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                  {kp.label}
                </p>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">{kp.detail}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/30 p-3.5 text-xs text-cyan-100 flex items-start gap-2">
            <Sparkles size={15} className="text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-cyan-300">Field Tip:</strong> {lesson.proTip}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/60 px-6 py-3.5">
          <span className="font-mono text-[11px] text-slate-400">
            Unlocks insight for: <span className="text-teal-300">{lesson.helpsWith}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-teal-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-teal-500 transition-colors"
          >
            Got It — Continue Mission
          </button>
        </div>
      </div>
    </div>
  );
}
