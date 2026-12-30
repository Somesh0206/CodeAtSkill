import {
  FileCode2,
  Printer,
  Trash2,
  Lock,
  Sun,
  Moon,
  Sparkles,
} from 'lucide-react';
import type { ScopingAnalysis } from '../types/brief';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  analysis: ScopingAnalysis | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onOpenAudit: () => void;
  onPrint: () => void;
  onClearAll: () => void;
  onReplayIntro: () => void;
}

export function Header({
  analysis,
  theme,
  onToggleTheme,
  onOpenAssistant,
  onOpenAudit,
  onPrint,
  onClearAll,
  onReplayIntro,
}: HeaderProps) {
  const score = analysis?.clarityScore ?? 0;
  const scoreBadgeClass =
    score >= 75
      ? 'bg-emerald-500/12 text-emerald-700 border-emerald-300/60 dark:text-emerald-300 dark:border-emerald-500/30'
      : score >= 40
        ? 'bg-amber-500/12 text-amber-800 border-amber-300/70 dark:text-amber-300 dark:border-amber-500/30'
        : 'bg-rose-500/12 text-rose-700 border-rose-300/70 dark:text-rose-300 dark:border-rose-500/30';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl transition-colors duration-300 dark:border-white/10 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onReplayIntro}
            title="BriefReady — Click to replay branded loading animation"
            className="group relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white p-1 shadow-sm transition-all duration-300 hover:scale-105 hover:shadow-md hover:shadow-indigo-500/20 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/15 cursor-pointer"
          >
            <img
              src="/logo.png"
              alt="BriefReady Logo"
              className="h-full w-full rounded-lg object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display bg-gradient-to-r from-slate-900 via-indigo-900 to-indigo-600 bg-clip-text text-base font-bold tracking-tight text-transparent sm:text-lg dark:from-white dark:via-indigo-200 dark:to-emerald-300">
                BriefReady
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:text-emerald-300">
                <Lock className="h-3 w-3" aria-hidden="true" />
                Local-Only
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Evidence-backed project scoping without silent assumptions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {analysis && analysis.rawText.trim().length > 0 && (
            <div
              className={`hidden items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold sm:inline-flex ${scoreBadgeClass}`}
              title={analysis.scoreBreakdown.formulaText}
            >
              <span>Clarity</span>
              <span className="font-mono font-bold">{score}/100</span>
            </div>
          )}

          {/* Voice AI Quick Trigger */}
          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300/60 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:shadow-md hover:shadow-indigo-500/35 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
            <span>Voice AI</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white/80 text-slate-700 shadow-2xs transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/15 dark:bg-slate-900/80 dark:text-amber-300 dark:hover:border-amber-400/50 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAudit}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <FileCode2 className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span className="hidden md:inline">Audit JSON</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            disabled={!analysis || !analysis.rawText.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/15 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" aria-hidden="true" />
            <span className="hidden sm:inline">Print</span>
          </button>

          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/70 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-rose-500 dark:border-white/10 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 cursor-pointer"
            title="Clear current draft and local browser storage"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Clear</span>
          </button>
        </div>
      </div>
    </header>
  );
}
