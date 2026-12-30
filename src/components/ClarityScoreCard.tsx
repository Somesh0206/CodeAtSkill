import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { SCOPING_DIMENSIONS } from '../engine/lexicon';
import type {
  ClarityScoreBreakdown,
  Finding,
  ScopingDimensionId,
} from '../types/brief';

interface ClarityScoreCardProps {
  breakdown: ClarityScoreBreakdown;
  findings: Finding[];
  onSelectDimension?: (dimensionId: ScopingDimensionId) => void;
}

export function ClarityScoreCard({
  breakdown,
  findings,
  onSelectDimension,
}: ClarityScoreCardProps) {
  const [showFormula, setShowFormula] = useState(false);

  // SVG Radial Gauge geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, breakdown.score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    breakdown.score >= 75
      ? '#10b981'
      : breakdown.score >= 40
        ? '#f59e0b'
        : '#f43f5e';

  const glowClass =
    breakdown.score >= 75
      ? 'drop-shadow-[0_0_10px_rgba(16,185,129,0.45)]'
      : breakdown.score >= 40
        ? 'drop-shadow-[0_0_10px_rgba(245,158,11,0.45)]'
        : 'drop-shadow-[0_0_10px_rgba(244,63,94,0.45)]';

  const riskBadgeClass =
    breakdown.score >= 75 && !breakdown.hasConflict
      ? 'border-emerald-200 bg-emerald-500/12 text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300'
      : breakdown.score >= 40
        ? 'border-amber-200 bg-amber-500/12 text-amber-900 dark:border-amber-500/30 dark:text-amber-300'
        : 'border-rose-200 bg-rose-500/12 text-rose-800 dark:border-rose-500/30 dark:text-rose-300';

  const getDimStatus = (dimId: ScopingDimensionId): 'Confirmed' | 'Unclear' | 'Missing' => {
    const dimItems = findings.filter((f) => f.dimensionId === dimId);
    if (dimItems.some((f) => f.status === 'Unclear' && f.summary.toLowerCase().includes('conflicting'))) {
      return 'Unclear';
    }
    if (dimItems.some((f) => f.status === 'Confirmed')) return 'Confirmed';
    if (dimItems.some((f) => f.status === 'Unclear')) return 'Unclear';
    return 'Missing';
  };

  return (
    <section
      aria-label="Scope Clarity Score"
      className="animate-fade-up relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 p-5 shadow-lg shadow-slate-200/50 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/75 dark:shadow-black/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Animated Radial SVG Gauge + Headline */}
        <div className="flex items-center gap-4">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
            <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-slate-200/80 dark:text-slate-800"
              />
              <circle
                cx="48"
                cy="48"
                r={radius}
                fill="none"
                stroke={strokeColor}
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-all duration-700 ease-out ${glowClass}`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
                {breakdown.score}
              </span>
              <span className="text-[10px] font-medium text-slate-400">/ 100</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
              Explainable Scope Clarity
            </span>
            <div>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${riskBadgeClass}`}
              >
                {breakdown.riskLevel}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs font-medium">
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200/80 bg-emerald-500/10 px-2 py-0.5 text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{breakdown.confirmedDimensions} Confirmed</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200/80 bg-amber-500/10 px-2 py-0.5 text-amber-900 dark:border-amber-500/30 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{breakdown.unclearDimensions} Unclear</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200/80 bg-rose-500/10 px-2 py-0.5 text-rose-800 dark:border-rose-500/30 dark:text-rose-300">
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{breakdown.missingDimensions} Missing</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 8-Dimension Interactive Scope Radar Heatmap */}
      <div className="mt-4 border-t border-slate-200/70 pt-3.5 dark:border-white/10">
        <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-semibold tracking-wider uppercase">
            8-Dimension Coverage Matrix
          </span>
          <span>Click any dimension to inspect</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {SCOPING_DIMENSIONS.map((dim) => {
            const st = getDimStatus(dim.id);
            const pillStyle =
              st === 'Confirmed'
                ? 'border-emerald-300/70 bg-emerald-500/10 text-emerald-900 hover:bg-emerald-500/20 dark:border-emerald-500/30 dark:text-emerald-200'
                : st === 'Unclear'
                  ? 'border-amber-300/80 bg-amber-500/10 text-amber-950 hover:bg-amber-500/20 dark:border-amber-500/35 dark:text-amber-200'
                  : 'border-rose-200/80 bg-rose-500/8 text-rose-900 hover:bg-rose-500/15 dark:border-rose-500/25 dark:text-rose-200';
            const dotStyle =
              st === 'Confirmed'
                ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]'
                : st === 'Unclear'
                  ? 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.75)]'
                  : 'bg-rose-500/80';

            return (
              <button
                key={dim.id}
                type="button"
                onClick={() => onSelectDimension?.(dim.id)}
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-medium transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer ${pillStyle}`}
                title={`${dim.label}: ${st}`}
              >
                <span className={`h-2 w-2 shrink-0 rounded-full ${dotStyle}`} aria-hidden="true" />
                <span className="truncate">{dim.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Explainable Formula Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/60 pt-2.5 dark:border-white/10">
        <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
          {breakdown.formulaText}
        </p>
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showFormula ? 'Hide formula' : 'How is this scored?'}</span>
          {showFormula ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showFormula && (
        <div className="animate-fade-up mt-2.5 rounded-2xl border border-slate-200/80 bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-700 dark:border-white/10 dark:bg-slate-950/60 dark:text-slate-300">
          <p className="font-semibold text-slate-900 dark:text-white">
            100% Explainable Deterministic Formula (Zero Black-Box Rating)
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              Each of the <strong>8 mandatory scoping dimensions</strong> confirmed by verbatim
              source evidence (or offline confirmation) awards <strong>+12.5 pts</strong>.
            </li>
            <li>
              Vague mentions (<code>Unclear</code>) receive <strong>+2.75 pts</strong> for intent
              detection while still demanding clarification.
            </li>
            <li>
              Extra vague modifiers on confirmed dimensions deduct <strong>−2 pts</strong> each (max
              −12), and conflicting timeline dates deduct <strong>−8 pts</strong>.
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
