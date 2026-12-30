import {
  History,
  BookmarkPlus,
  Trash2,
  ArrowUpRight,
  AlertTriangle,
  BarChart3,
} from 'lucide-react';
import {
  computeRecurringVagueTerms,
  type HistoryEntry,
} from '../utils/history';

interface HistoryViewProps {
  history: HistoryEntry[];
  canSaveCurrent: boolean;
  onSaveCurrent: () => void;
  onLoadEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  history,
  canSaveCurrent,
  onSaveCurrent,
  onLoadEntry,
  onDeleteEntry,
  onClearHistory,
}: HistoryViewProps) {
  const avgScore =
    history.length > 0
      ? Math.round(
          history.reduce((sum, item) => sum + item.clarityScore, 0) / history.length
        )
      : 0;
  const topTraps = computeRecurringVagueTerms(history);

  return (
    <section
      aria-label="Local Project History Archive"
      className="animate-fade-up space-y-6"
    >
      {/* Header & Summary Stats */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
            <History className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Local Project History &amp; Ambiguity Insights
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              100% stored in your browser. Track past client scopes and spot recurring vague phrases
              before they cause rework.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!canSaveCurrent}
            onClick={onSaveCurrent}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Save Current Brief</span>
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-white/10 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Archive</span>
            </button>
          )}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/75">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
            <BarChart3 className="h-4 w-4 text-indigo-500" aria-hidden="true" />
            <span>Saved Scopes</span>
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 dark:text-white">
            {history.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Avg. Scope Clarity:{' '}
            <strong className="font-mono text-slate-800 dark:text-slate-200">
              {avgScore}/100
            </strong>
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm md:col-span-2 dark:border-white/10 dark:bg-slate-900/75">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase dark:text-slate-400">
            <AlertTriangle className="h-4 w-4 text-amber-500" aria-hidden="true" />
            <span>Most Frequent Vague Terms Across Clients</span>
          </div>
          {topTraps.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Save analysed client requests to see which subjective buzzwords appear most often in
              your intake threads.
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {topTraps.map((trap) => (
                <span
                  key={trap.term}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/70 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-900 dark:border-amber-500/30 dark:text-amber-200"
                >
                  <span className="font-mono font-semibold">"{trap.term}"</span>
                  <span className="rounded-md bg-white/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:bg-slate-950/60 dark:text-amber-300">
                    ×{trap.count}
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Saved Items List */}
      {history.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/75 px-6 py-14 text-center dark:border-white/15 dark:bg-slate-900/50">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No saved briefs in your local archive yet
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Click &ldquo;Save Current Brief&rdquo; above or analyse any request to build your
            private scoping library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {history.map((entry) => {
            const scoreBadge =
              entry.clarityScore >= 75
                ? 'border-emerald-200 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300'
                : entry.clarityScore >= 40
                  ? 'border-amber-200 bg-amber-500/12 text-amber-900 dark:border-amber-500/30 dark:text-amber-300'
                  : 'border-rose-200 bg-rose-500/12 text-rose-800 dark:border-rose-500/30 dark:text-rose-300';

            return (
              <div
                key={entry.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-2xs transition-all hover:border-indigo-300 dark:border-white/10 dark:bg-slate-900/75 dark:hover:border-indigo-400/50"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {entry.title}
                    </h3>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold ${scoreBadge}`}
                    >
                      {entry.clarityScore}/100
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {entry.rawText}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-white/8">
                  <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {entry.confirmedCount}C
                    </span>
                    <span className="text-amber-700 dark:text-amber-400">
                      {entry.unclearCount}U
                    </span>
                    <span className="text-rose-700 dark:text-rose-400">
                      {entry.missingCount}M
                    </span>
                    <span>•</span>
                    <span>{new Date(entry.savedAt).toLocaleDateString()}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadEntry(entry)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Delete saved brief ${entry.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
