import { Flag, Search } from 'lucide-react';
import { DetectiveClue } from '../../types';

interface PromptDetectiveBoardProps {
  clues: DetectiveClue[];
  selectedClaimId: string;
  onSelectClaim: (id: string) => void;
}

export function PromptDetectiveBoard({
  clues,
  selectedClaimId,
  onSelectClaim,
}: PromptDetectiveBoardProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Search size={17} className="text-teal-700" />
        Investigation Board: Inspect AIVA’s Claims &amp; Flag the Unsupported Hallucination
      </div>

      <div className="space-y-2.5">
        {clues.map((clue) => {
          const isFlagged = selectedClaimId === clue.id;
          return (
            <button
              key={clue.id}
              type="button"
              onClick={() => onSelectClaim(clue.id)}
              className={`w-full text-left rounded-xl border p-4 transition-all flex items-start justify-between gap-3 ${
                isFlagged
                  ? 'border-amber-500 bg-amber-50/70 ring-2 ring-amber-400/40'
                  : 'border-slate-200 bg-[#FAF9F6] hover:bg-white hover:border-slate-300'
              }`}
            >
              <span className="text-sm text-slate-800 leading-relaxed">{clue.claimText}</span>
              <span
                className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  isFlagged
                    ? 'bg-amber-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <Flag size={11} />
                {isFlagged ? 'Flagged' : 'Flag Claim'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
