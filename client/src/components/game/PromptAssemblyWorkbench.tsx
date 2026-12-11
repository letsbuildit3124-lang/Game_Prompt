import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Puzzle, Trash2 } from 'lucide-react';
import { AssemblyBlock } from '../../types';

interface PromptAssemblyWorkbenchProps {
  blocks: AssemblyBlock[];
  value: string;
  onChangePrompt: (assembled: string) => void;
}

const CATEGORY_COLORS: Record<AssemblyBlock['category'], string> = {
  Role: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Context: 'bg-sky-50 text-sky-700 border-sky-200',
  Instruction: 'bg-teal-50 text-teal-800 border-teal-200',
  Audience: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Constraints: 'bg-amber-50 text-amber-800 border-amber-200',
  'Output Format': 'bg-slate-100 text-slate-700 border-slate-300',
};

export function PromptAssemblyWorkbench({
  blocks,
  value,
  onChangePrompt,
}: PromptAssemblyWorkbenchProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    const assembled = selectedIds
      .map((id) => blocks.find((b) => b.id === id)?.snippet)
      .filter(Boolean)
      .join(' ');
    if (selectedIds.length > 0) {
      onChangePrompt(assembled);
    }
  }, [selectedIds, blocks, onChangePrompt]);

  const addBlock = (id: string) => {
    if (!selectedIds.includes(id)) {
      setSelectedIds((prev) => [...prev, id]);
    }
  };

  const removeBlock = (id: string) => {
    const next = selectedIds.filter((item) => item !== id);
    setSelectedIds(next);
    if (next.length === 0) {
      onChangePrompt('');
    }
  };

  const moveBlock = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= selectedIds.length) return;
    const copy = [...selectedIds];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setSelectedIds(copy);
  };

  const availableBlocks = blocks.filter((b) => !selectedIds.includes(b.id));
  const selectedBlocks = selectedIds
    .map((id) => blocks.find((b) => b.id === id))
    .filter((b): b is AssemblyBlock => Boolean(b));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Puzzle size={17} className="text-teal-700" />
          Engineering Workbench: Select &amp; Arrange Relevant Components
        </div>
        <span className="text-xs text-slate-500">
          {selectedBlocks.length} component{selectedBlocks.length === 1 ? '' : 's'} mounted
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Component Tray */}
        <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Available Prompt Components
          </p>
          {availableBlocks.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              All components mounted in workbench.
            </p>
          ) : (
            availableBlocks.map((block) => (
              <div
                key={block.id}
                className="rounded-lg border border-slate-200 bg-white p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold ${
                      CATEGORY_COLORS[block.category]
                    }`}
                  >
                    {block.category}
                  </span>
                  <p className="mt-1 text-xs font-semibold text-slate-900">{block.label}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{block.snippet}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addBlock(block.id)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  <Plus size={13} />
                  Add
                </button>
              </div>
            ))
          )}
        </div>

        {/* Active Assembly Pipeline */}
        <div className="rounded-xl border border-teal-200 bg-white p-4 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-800">
            Assembled Sequence (Top → Bottom)
          </p>
          {selectedBlocks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              Click <strong>Add</strong> on relevant components from the tray to build your prompt.
              Skip irrelevant distractors!
            </div>
          ) : (
            selectedBlocks.map((block, idx) => (
              <div
                key={block.id}
                className="rounded-lg border border-slate-200 bg-[#FAF9F6] p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">#{idx + 1}</span>
                    <span
                      className={`inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                        CATEGORY_COLORS[block.category]
                      }`}
                    >
                      {block.category}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {block.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{block.snippet}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveBlock(idx, -1)}
                    aria-label={`Move ${block.label} up`}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === selectedBlocks.length - 1}
                    onClick={() => moveBlock(idx, 1)}
                    aria-label={`Move ${block.label} down`}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-200 disabled:opacity-30"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(block.id)}
                    aria-label={`Remove ${block.label}`}
                    className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Live Preview & Fine-Tune */}
      <div>
        <label htmlFor="assembled-preview" className="block text-xs font-semibold text-slate-700 mb-1.5">
          Live Assembled Prompt Preview (Editable)
        </label>
        <textarea
          id="assembled-preview"
          rows={4}
          value={value}
          onChange={(e) => onChangePrompt(e.target.value)}
          placeholder="Your assembled prompt will appear here..."
          className="font-mono w-full rounded-xl border border-slate-300 bg-[#FAF9F6] p-3.5 text-xs sm:text-sm text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        />
      </div>
    </div>
  );
}
