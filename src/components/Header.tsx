import { FileCode2, Printer, Trash2, Lock } from 'lucide-react';
import type { ScopingAnalysis } from '../types/brief';

interface HeaderProps {
  analysis: ScopingAnalysis | null;
  onOpenAudit: () => void;
  onPrint: () => void;
  onClearAll: () => void;
  onReplayIntro: () => void;
}

export function Header({
  analysis,
  onOpenAudit,
  onPrint,
  onClearAll,
  onReplayIntro,
}: HeaderProps) {
  const score = analysis?.clarityScore ?? 0;
  const scoreBadgeClass =
    score >= 75
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : score >= 40
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-rose-50 text-rose-800 border-rose-200';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReplayIntro}
            title="BriefReady — Click to preview branded loading screen"
            className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer"
          >
            <img
              src="/logo.png"
              alt="BriefReady Logo"
              className="h-full w-full rounded-lg object-contain"
            />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                BriefReady
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Local-Only • Zero Uploads
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Evidence-backed project scoping without silent assumptions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analysis && analysis.rawText.trim().length > 0 && (
            <div
              className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold sm:inline-flex ${scoreBadgeClass}`}
              title={analysis.scoreBreakdown.formulaText}
            >
              <span>Clarity Score:</span>
              <span className="font-mono">{score}/100</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAudit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>Audit JSON &amp; Guardrails</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            disabled={!analysis || !analysis.rawText.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            <span className="hidden sm:inline">Print Summary</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-600 cursor-pointer"
            title="Clear current draft and local browser storage"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Clear All</span>
          </button>
        </div>
      </div>
    </header>
  );
}
