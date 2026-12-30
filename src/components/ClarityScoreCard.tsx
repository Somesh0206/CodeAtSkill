import { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Calculator,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { ClarityScoreBreakdown } from '../types/brief';

interface ClarityScoreCardProps {
  breakdown: ClarityScoreBreakdown;
}

export function ClarityScoreCard({ breakdown }: ClarityScoreCardProps) {
  const [showFormula, setShowFormula] = useState(false);

  const barColor =
    breakdown.score >= 75
      ? 'bg-emerald-500'
      : breakdown.score >= 40
        ? 'bg-amber-500'
        : 'bg-rose-500';

  const riskBadgeClass =
    breakdown.score >= 75 && !breakdown.hasConflict
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : breakdown.score >= 40
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-rose-200 bg-rose-50 text-rose-800';

  return (
    <section
      aria-label="Scope Clarity Score"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Scope Clarity Score
            </span>
            <div className="mt-0.5 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-slate-900">
                {breakdown.score}
              </span>
              <span className="text-sm font-medium text-slate-400">/ 100</span>
              <span
                className={`ml-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${riskBadgeClass}`}
              >
                {breakdown.riskLevel}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{breakdown.confirmedDimensions} Confirmed</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-900">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{breakdown.unclearDimensions} Unclear</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-800">
            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{breakdown.missingDimensions} Missing</span>
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div
        className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={breakdown.score}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Scope Clarity Score out of 100"
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.max(breakdown.score, 2)}%` }}
        />
      </div>

      {/* Explainable Scoring Toggle (Section 6.3) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] text-slate-600">{breakdown.formulaText}</p>
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800 focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showFormula ? 'Hide formula' : 'How is this calculated?'}</span>
          {showFormula ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {showFormula && (
        <div className="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900">
            100% Explainable Deterministic Formula (No Black-Box AI Rating)
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>
              Each of the <strong>8 mandatory scoping dimensions</strong> confirmed by a verbatim quote
              (or explicit user offline confirmation) awards <strong>+12.5 points</strong>.
            </li>
            <li>
              Dimensions mentioned vaguely (<code>Unclear</code>) receive <strong>+2.75 points</strong>{' '}
              for surfacing intent, while still flagging clarification.
            </li>
            <li>
              Extra subjective modifiers on confirmed dimensions deduct <strong>−2 points</strong>{' '}
              each (max −12), and conflicting timeline dates deduct <strong>−8 points</strong>.
            </li>
          </ul>
        </div>
      )}
    </section>
  );
}
