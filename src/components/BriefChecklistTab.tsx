import { useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  Download,
  Plus,
  Trash2,
  Lock,
  CheckSquare,
} from 'lucide-react';
import type { BriefSection, ChecklistItem, ScopingAnalysis } from '../types/brief';
import {
  downloadMarkdownFile,
  formatBriefAsMarkdown,
  formatChecklistAsMarkdown,
} from '../utils/clipboard';
import { CopyButton } from './CopyButton';

interface BriefChecklistTabProps {
  analysis: ScopingAnalysis;
  briefSections: BriefSection[];
  checklist: ChecklistItem[];
  onUpdateBriefSection: (dimensionId: BriefSection['dimensionId'], content: string) => void;
  onToggleChecklistItem: (id: string) => void;
  onUpdateChecklistText: (id: string, text: string) => void;
  onAddChecklistItem: (text: string) => void;
  onDeleteChecklistItem: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function BriefChecklistTab({
  analysis,
  briefSections,
  checklist,
  onUpdateBriefSection,
  onToggleChecklistItem,
  onUpdateChecklistText,
  onAddChecklistItem,
  onDeleteChecklistItem,
  onNotify,
}: BriefChecklistTabProps) {
  const [newTaskText, setNewTaskText] = useState('');

  const unresolvedCount = briefSections.filter((s) => !s.isResolved).length;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTaskText.trim();
    if (!clean) return;
    onAddChecklistItem(clean);
    setNewTaskText('');
  };

  const handleDownloadMd = () => {
    const md = formatBriefAsMarkdown(analysis, briefSections, checklist);
    downloadMarkdownFile(`briefready-${analysis.requestId}.md`, md);
    onNotify('Downloaded BriefReady Markdown summary (.md)', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Zero-Guess Brief Lock Banner + Export Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-indigo-950">
              Zero-Guess Brief Lock Active
            </p>
            <p className="text-xs text-indigo-800/90">
              {unresolvedCount > 0
                ? `${unresolvedCount} of 8 dimensions remain marked "To be confirmed". Edits update exported copy immediately.`
                : 'All 8 scoping dimensions have confirmed details and are ready to export.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CopyButton
            label="Copy Brief"
            copiedLabel="Brief Copied"
            variant="primary"
            getText={() => formatBriefAsMarkdown(analysis, briefSections, checklist)}
            onCopied={(ok) =>
              onNotify(
                ok ? 'Editable brief copied to clipboard (zero external transmission).' : 'Clipboard copy failed.',
                ok ? 'success' : 'warning'
              )
            }
          />
          <button
            type="button"
            onClick={handleDownloadMd}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export .md</span>
          </button>
        </div>
      </div>

      {/* Inline-Editable 8-Dimension Brief */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
          Editable Project Brief (8 Mandatory Dimensions)
        </h3>

        <div className="grid grid-cols-1 gap-3">
          {briefSections.map((sec) => (
            <div
              key={sec.dimensionId}
              className={`rounded-xl border p-3.5 transition-colors ${
                sec.isResolved
                  ? 'border-slate-200 bg-white'
                  : 'border-rose-200 bg-rose-50/25'
              }`}
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={`brief-${sec.dimensionId}`}
                  className="text-sm font-semibold text-slate-900"
                >
                  {sec.title}
                </label>

                {sec.isResolved ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>Confirmed</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-900">
                    <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                    <span>To be confirmed</span>
                  </span>
                )}
              </div>

              <textarea
                id={`brief-${sec.dimensionId}`}
                value={sec.content}
                onChange={(e) => onUpdateBriefSection(sec.dimensionId, e.target.value)}
                rows={Math.min(4, Math.max(2, sec.content.split('\n').length))}
                className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs leading-relaxed text-slate-800 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Deliverables Checklist */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Deliverables Checklist ({checklist.filter((c) => c.checked).length}/{checklist.length})
            </h3>
          </div>

          <CopyButton
            label="Copy Checklist"
            copiedLabel="Checklist Copied"
            variant="secondary"
            getText={() => formatChecklistAsMarkdown(checklist)}
            onCopied={(ok) =>
              onNotify(
                ok ? 'Deliverables checklist copied to clipboard.' : 'Clipboard copy failed.',
                ok ? 'success' : 'warning'
              )
            }
          />
        </div>

        <ul className="space-y-2">
          {checklist.map((item) => (
            <li
              key={item.id}
              className={`flex items-start gap-2.5 rounded-xl border p-2.5 ${
                item.status === 'Confirmed'
                  ? 'border-slate-200 bg-slate-50/50'
                  : 'border-amber-200 bg-amber-50/40'
              }`}
            >
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => onToggleChecklistItem(item.id)}
                aria-label={`Mark deliverable complete: ${item.text}`}
                className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  value={item.text}
                  onChange={(e) => onUpdateChecklistText(item.id, e.target.value)}
                  aria-label="Edit checklist item text"
                  className={`w-full bg-transparent text-xs font-medium focus:bg-white focus:px-1.5 focus:py-0.5 focus:outline-indigo-500 rounded ${
                    item.checked ? 'text-slate-400 line-through' : 'text-slate-800'
                  }`}
                />
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      item.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {item.status}
                  </span>
                  {item.sourceQuote && (
                    <span className="truncate font-mono text-[10px] text-slate-500">
                      Source: "{item.sourceQuote}"
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteChecklistItem(item.id)}
                aria-label={`Delete checklist item: ${item.text}`}
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <form onSubmit={handleAddTask} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="Add a verified deliverable or sign-off item..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTaskText.trim()}
            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>
      </div>
    </div>
  );
}
