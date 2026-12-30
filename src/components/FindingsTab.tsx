import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Quote,
  UserCheck,
  RotateCcw,
} from 'lucide-react';
import type { Finding, FindingStatus } from '../types/brief';

interface FindingsTabProps {
  findings: Finding[];
  activeFindingId: string | null;
  onSelectFinding: (findingId: string) => void;
  onOverrideFinding: (findingId: string, verifiedNote: string) => void;
  onRevertOverride: (findingId: string) => void;
}

export function FindingsTab({
  findings,
  activeFindingId,
  onSelectFinding,
  onOverrideFinding,
  onRevertOverride,
}: FindingsTabProps) {
  const [filter, setFilter] = useState<'ALL' | FindingStatus>('ALL');
  const [editingOverrideId, setEditingOverrideId] = useState<string | null>(null);
  const [overrideInput, setOverrideInput] = useState('');
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!activeFindingId) return;
    const el = cardRefs.current[activeFindingId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeFindingId]);

  const counts = {
    Confirmed: findings.filter((f) => f.status === 'Confirmed').length,
    Unclear: findings.filter((f) => f.status === 'Unclear').length,
    Missing: findings.filter((f) => f.status === 'Missing').length,
  };

  const orderedGroups: FindingStatus[] = ['Confirmed', 'Unclear', 'Missing'];
  const visibleGroups = filter === 'ALL' ? orderedGroups : [filter];

  const handleSaveOverride = (findingId: string) => {
    const clean = overrideInput.trim();
    if (!clean) return;
    onOverrideFinding(findingId, clean);
    setEditingOverrideId(null);
    setOverrideInput('');
  };

  return (
    <div className="space-y-4">
      {/* Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter findings by status"
        >
          {(
            [
              { key: 'ALL', label: `All (${findings.length})` },
              { key: 'Confirmed', label: `Confirmed (${counts.Confirmed})` },
              { key: 'Unclear', label: `Unclear (${counts.Unclear})` },
              { key: 'Missing', label: `Missing (${counts.Missing})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-xl border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                filter === tab.key
                  ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs dark:border-indigo-500 dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Every Confirmed/Unclear finding cites verbatim text
        </span>
      </div>

      {/* Grouped Findings */}
      {visibleGroups.map((statusGroup) => {
        const groupItems = findings.filter((f) => f.status === statusGroup);
        if (groupItems.length === 0) return null;

        const groupHeadingStyle =
          statusGroup === 'Confirmed'
            ? 'text-emerald-800 dark:text-emerald-300'
            : statusGroup === 'Unclear'
              ? 'text-amber-900 dark:text-amber-300'
              : 'text-rose-800 dark:text-rose-300';

        const GroupIcon =
          statusGroup === 'Confirmed'
            ? CheckCircle2
            : statusGroup === 'Unclear'
              ? AlertTriangle
              : HelpCircle;

        return (
          <div key={statusGroup} className="space-y-2.5">
            <div
              className={`flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase ${groupHeadingStyle}`}
            >
              <GroupIcon className="h-4 w-4" aria-hidden="true" />
              <span>
                {statusGroup} ({groupItems.length})
              </span>
            </div>

            <div className="space-y-2.5">
              {groupItems.map((finding) => {
                const isActive = finding.id === activeFindingId;
                const isEditingThis = editingOverrideId === finding.id;

                const cardBorder = isActive
                  ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50/40 dark:border-indigo-400 dark:bg-indigo-500/15'
                  : finding.status === 'Confirmed'
                    ? 'border-emerald-200/80 bg-white/90 hover:border-emerald-300 dark:border-emerald-500/25 dark:bg-slate-900/70 dark:hover:border-emerald-400/50'
                    : finding.status === 'Unclear'
                      ? 'border-amber-200/90 bg-white/90 hover:border-amber-300 dark:border-amber-500/25 dark:bg-slate-900/70 dark:hover:border-amber-400/50'
                      : 'border-rose-200/70 bg-rose-50/25 hover:border-rose-300 dark:border-rose-500/25 dark:bg-rose-500/8 dark:hover:border-rose-400/45';

                const badgeClass =
                  finding.status === 'Confirmed'
                    ? 'bg-emerald-500/12 text-emerald-800 border-emerald-300/60 dark:text-emerald-300 dark:border-emerald-500/30'
                    : finding.status === 'Unclear'
                      ? 'bg-amber-500/12 text-amber-900 border-amber-300/70 dark:text-amber-300 dark:border-amber-500/30'
                      : 'bg-rose-500/12 text-rose-800 border-rose-300/70 dark:text-rose-300 dark:border-rose-500/30';

                return (
                  <div
                    key={finding.id}
                    ref={(el) => {
                      cardRefs.current[finding.id] = el;
                    }}
                    className={`rounded-2xl border p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${cardBorder}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {finding.category}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}
                        >
                          <GroupIcon className="h-3 w-3" aria-hidden="true" />
                          <span>{finding.status}</span>
                        </span>
                        {finding.vagueTerm && (
                          <span className="rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:text-amber-200">
                            {finding.vagueTerm.vagueClass} Ambiguity
                          </span>
                        )}
                        {finding.isUserOverridden && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-800 dark:text-indigo-200">
                            <UserCheck className="h-3 w-3" aria-hidden="true" />
                            Offline Confirmed
                          </span>
                        )}
                      </div>

                      {finding.status !== 'Confirmed' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingOverrideId(isEditingThis ? null : finding.id);
                            setOverrideInput(finding.userNote ?? '');
                          }}
                          className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 hover:underline dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                        >
                          + Confirm from offline call
                        </button>
                      ) : finding.isUserOverridden ? (
                        <button
                          type="button"
                          onClick={() => onRevertOverride(finding.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Revert
                        </button>
                      ) : null}
                    </div>

                    <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {finding.summary}
                    </p>

                    {finding.exactQuote ? (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectFinding(finding.id)}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-xl border border-slate-200/90 bg-slate-50 px-2.5 py-1 text-left font-mono text-xs text-slate-800 transition-colors hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-white/10 dark:bg-slate-950/70 dark:text-slate-200 dark:hover:border-indigo-400/60 dark:hover:bg-indigo-500/20 dark:hover:text-white cursor-pointer"
                          title="Click to scroll and highlight exact phrase in original request"
                        >
                          <Quote
                            className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400"
                            aria-hidden="true"
                          />
                          <span className="truncate">"{finding.exactQuote}"</span>
                          {finding.startIndex !== null && finding.endIndex !== null && (
                            <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500">
                              [{finding.startIndex}:{finding.endIndex}]
                            </span>
                          )}
                        </button>
                      </div>
                    ) : (
                      <p className="mt-2 font-mono text-[11px] text-rose-700/85 dark:text-rose-300/80">
                        No phrase cited — locked as To be confirmed (zero invented details)
                      </p>
                    )}

                    {isEditingThis && (
                      <div className="animate-fade-up mt-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-400/30 dark:bg-indigo-500/15">
                        <label
                          htmlFor={`override-${finding.id}`}
                          className="block text-xs font-semibold text-indigo-950 dark:text-indigo-100"
                        >
                          Record verbal/offline client confirmation (Human-in-the-loop):
                        </label>
                        <input
                          id={`override-${finding.id}`}
                          type="text"
                          value={overrideInput}
                          onChange={(e) => setOverrideInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveOverride(finding.id);
                          }}
                          placeholder="e.g., Client confirmed on call: 4 pages (Home, About, Services, Contact)"
                          className="mt-1.5 w-full rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-400/40 dark:bg-slate-950 dark:text-white"
                        />
                        <div className="mt-2 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingOverrideId(null)}
                            className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 dark:text-slate-300 dark:hover:bg-white/10 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveOverride(finding.id)}
                            disabled={!overrideInput.trim()}
                            className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 cursor-pointer"
                          >
                            Mark Confirmed
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
