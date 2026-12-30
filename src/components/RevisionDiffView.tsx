import { useMemo, useState } from 'react';
import {
  GitCompareArrows,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  TrendingUp,
  Check,
} from 'lucide-react';
import {
  compareClientRevision,
  SAMPLE_FOLLOWUP_REPLY,
} from '../engine/revisionDiff';
import type { ScopingAnalysis } from '../types/brief';

interface RevisionDiffViewProps {
  initialRequest: string;
  onAdoptCombinedRequest: (combinedAnalysis: ScopingAnalysis) => void;
}

export function RevisionDiffView({
  initialRequest,
  onAdoptCombinedRequest,
}: RevisionDiffViewProps) {
  const [followUpText, setFollowUpText] = useState('');

  const diff = useMemo(
    () => compareClientRevision(initialRequest, followUpText),
    [initialRequest, followUpText]
  );

  const renderStatusPill = (status: 'Confirmed' | 'Unclear' | 'Missing') => {
    if (status === 'Confirmed') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Confirmed
        </span>
      );
    }
    if (status === 'Unclear') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-500/12 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:border-amber-500/30 dark:text-amber-300">
          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
          Unclear
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-500/12 px-2 py-0.5 text-[11px] font-semibold text-rose-800 dark:border-rose-500/30 dark:text-rose-300">
        <HelpCircle className="h-3 w-3" aria-hidden="true" />
        Missing
      </span>
    );
  };

  return (
    <section
      aria-label="Side-by-Side Revision Diff View"
      className="animate-fade-up space-y-6"
    >
      {/* Clean Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
            <GitCompareArrows className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Side-by-Side Revision Diff
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste your client&apos;s follow-up reply to automatically upgrade{' '}
              <strong>Missing</strong> &amp; <strong>Unclear</strong> items to{' '}
              <strong>Confirmed</strong> with verbatim evidence.
            </p>
          </div>
        </div>

        {/* Live Score Delta Pill */}
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-2.5 dark:border-white/10 dark:bg-slate-950/70">
          <div className="text-center">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Before
            </div>
            <div className="font-mono text-lg font-bold text-slate-600 dark:text-slate-300">
              {diff.scoreBefore}
            </div>
          </div>
          <ArrowRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <div className="text-center">
            <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              After
            </div>
            <div className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
              {diff.scoreAfter}
            </div>
          </div>
          {diff.scoreDelta !== 0 && (
            <span
              className={`ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
                diff.scoreDelta > 0
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              {diff.scoreDelta > 0 ? `+${diff.scoreDelta}` : diff.scoreDelta} pts
            </span>
          )}
        </div>
      </div>

      {/* Side-by-Side Inputs */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-3xl border border-slate-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/75">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              1. Initial Client Request
            </h3>
            <span className="font-mono text-[11px] text-slate-400">
              Score: {diff.scoreBefore}/100
            </span>
          </div>
          <div className="min-h-[150px] whitespace-pre-wrap rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-sm leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-300">
            {initialRequest.trim() || 'No initial request loaded yet. Load one in the Workspace tab.'}
          </div>
        </div>

        <div className="rounded-3xl border border-indigo-200/80 bg-white/90 p-5 shadow-sm backdrop-blur-xl dark:border-indigo-400/25 dark:bg-slate-900/75">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="followup-reply-input"
              className="text-xs font-bold tracking-wider text-indigo-700 uppercase dark:text-indigo-300"
            >
              2. Paste Client Follow-Up Reply
            </label>
            <button
              type="button"
              onClick={() => setFollowUpText(SAMPLE_FOLLOWUP_REPLY)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 cursor-pointer"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Try Sample Client Reply</span>
            </button>
          </div>
          <textarea
            id="followup-reply-input"
            value={followUpText}
            onChange={(e) => setFollowUpText(e.target.value)}
            rows={6}
            placeholder="Paste what the client replied after you sent your BriefReady questions..."
            className="w-full resize-y rounded-2xl border border-slate-300/90 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 focus:outline-none dark:border-white/15 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400"
          />
        </div>
      </div>

      {/* 8-Dimension Upgrade Matrix */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/75">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-white/10">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Dimension Status Comparison ({diff.upgradedCount} upgraded,{' '}
              {diff.remainingOpenCount} still open)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every upgraded dimension cites exact new phrases from the client&apos;s reply.
            </p>
          </div>

          <button
            type="button"
            disabled={!followUpText.trim()}
            onClick={() => onAdoptCombinedRequest(diff.combinedAnalysis)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Adopt Upgraded Scope into Workspace</span>
          </button>
        </div>

        <div className="divide-y divide-slate-200/70 dark:divide-white/8">
          {diff.rows.map((row) => (
            <div
              key={row.dimensionId}
              className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors ${
                row.change === 'upgraded'
                  ? 'bg-emerald-500/6 dark:bg-emerald-500/10'
                  : ''
              }`}
            >
              <div className="min-w-[180px]">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {row.label}
                  </span>
                  {row.change === 'upgraded' && (
                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      UPGRADED
                    </span>
                  )}
                </div>
                {row.newlyConfirmedQuotes.length > 0 && (
                  <p className="mt-1 font-mono text-[11px] text-emerald-700 dark:text-emerald-300">
                    New evidence: {row.newlyConfirmedQuotes.map((q) => `"${q}"`).join(', ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {renderStatusPill(row.beforeStatus)}
                <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                {renderStatusPill(row.afterStatus)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
