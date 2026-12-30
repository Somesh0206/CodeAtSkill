import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Loader2 } from 'lucide-react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const BOOT_STEPS = [
  'Loading deterministic ambiguity lexicon',
  'Arming No-Quote-No-Confirmation guardrails',
  'Mounting 100% local-only scoping workspace',
];

export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      const quickTimer = window.setTimeout(() => {
        setStepIndex(BOOT_STEPS.length);
        onComplete();
      }, 450);
      return () => window.clearTimeout(quickTimer);
    }

    const t1 = window.setTimeout(() => setStepIndex(1), 420);
    const t2 = window.setTimeout(() => setStepIndex(2), 860);
    const t3 = window.setTimeout(() => setStepIndex(3), 1300);
    const t4 = window.setTimeout(() => setExiting(true), 1520);
    const t5 = window.setTimeout(() => onComplete(), 1920);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
    };
  }, [onComplete]);

  const progress = Math.min(100, Math.round((stepIndex / BOOT_STEPS.length) * 100));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading BriefReady workspace"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 px-6 text-slate-50 transition-opacity duration-400 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle radial background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/3 -translate-y-1/3 rounded-full bg-emerald-500/15 blur-2xl" />
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Generated BriefReady Logo */}
        <div className="relative mb-6">
          <div
            aria-hidden="true"
            className="logo-halo absolute -inset-2 rounded-3xl bg-gradient-to-tr from-indigo-500/40 via-violet-500/20 to-emerald-400/40 blur-md"
          />
          <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-white p-2 shadow-2xl">
            <img
              src="/logo.png"
              alt="BriefReady Logo"
              className="h-full w-full rounded-xl object-contain"
            />
          </div>
        </div>

        {/* Brand Wordmark */}
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            BriefReady
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Local-First
          </span>
        </div>

        <p className="mt-2 text-sm text-slate-300">
          Evidence-Backed Project Scoping Without Silent Assumptions
        </p>

        {/* Progress Bar */}
        <div className="mt-7 w-full overflow-hidden rounded-full bg-slate-800/90 p-0.5">
          <div
            className="h-1.5 rounded-full bg-gradient-to-r from-indigo-500 via-violet-400 to-emerald-400 transition-all duration-300 ease-out"
            style={{ width: `${Math.max(12, progress)}%` }}
          />
        </div>

        {/* Boot Verification Steps */}
        <ul className="mt-5 w-full space-y-2 text-left text-xs">
          {BOOT_STEPS.map((label, idx) => {
            const done = stepIndex > idx;
            const active = stepIndex === idx;
            return (
              <li
                key={label}
                className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
                  done
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                    : active
                      ? 'border-indigo-400/40 bg-indigo-500/10 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/50 text-slate-500'
                }`}
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : active ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-indigo-400" aria-hidden="true" />
                ) : (
                  <span className="h-4 w-4 shrink-0 rounded-full border border-slate-700" aria-hidden="true" />
                )}
                <span className="font-mono text-[11px]">{label}</span>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          onClick={onComplete}
          className="mt-6 text-xs font-medium text-slate-400 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400 cursor-pointer"
        >
          Skip intro →
        </button>
      </div>
    </div>
  );
}
