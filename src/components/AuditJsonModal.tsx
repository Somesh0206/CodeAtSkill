import { useEffect, useRef, useState } from 'react';
import {
  X,
  ShieldCheck,
  ShieldAlert,
  FlaskConical,
  Lock,
} from 'lucide-react';
import type { GuardrailEvent, ScopingAnalysis } from '../types/brief';
import {
  redactContactIdentifiers,
  runHallucinationGuardrailDemo,
} from '../engine/optionalAi';
import { CopyButton } from './CopyButton';

interface AuditJsonModalProps {
  isOpen: boolean;
  analysis: ScopingAnalysis | null;
  onClose: () => void;
}

export function AuditJsonModal({ isOpen, analysis, onClose }: AuditJsonModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [simulatedEvents, setSimulatedEvents] = useState<GuardrailEvent[] | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const auditableJson = analysis
    ? JSON.stringify(
        {
          requestId: analysis.requestId,
          engineMode: analysis.engineMode,
          rawText: analysis.rawText,
          clarityScore: analysis.clarityScore,
          findings: analysis.findings.map((f) => ({
            id: f.id,
            category: f.category,
            status: f.status,
            summary: f.summary,
            exactQuote: f.exactQuote,
            startIndex: f.startIndex,
            endIndex: f.endIndex,
          })),
          missingDecisions: analysis.missingDecisions,
          clientQuestions: analysis.clientQuestions
            .filter((q) => q.included)
            .map((q) => ({ priority: q.priority, text: q.text })),
        },
        null,
        2
      )
    : '{}';

  const redactionPreview = analysis
    ? redactContactIdentifiers(analysis.rawText)
    : { redactedText: '', redactionCount: 0 };

  const handleSimulateHallucination = () => {
    const text = analysis?.rawText || 'Build a modern website quickly.';
    const res = runHallucinationGuardrailDemo(text);
    setSimulatedEvents(res.guardrailEvents);
  };

  return (
    <dialog
      ref={dialogRef}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      aria-labelledby="audit-modal-title"
      className="m-auto max-h-[88vh] w-[min(92vw,840px)] overflow-hidden rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <div>
            <h2 id="audit-modal-title" className="text-base font-bold text-slate-900 dark:text-white">
              Auditable JSON &amp; Anti-Hallucination Guardrails
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every Confirmed/Unclear item must pass verbatim substring verification against rawText.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close audit modal"
          className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[72vh] space-y-5 overflow-y-auto p-5">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-400/25 dark:bg-indigo-500/12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold tracking-wider text-indigo-950 uppercase dark:text-indigo-100">
                Live Guardrail Test: "No Quote, No Confirmation"
              </h3>
              <p className="mt-0.5 text-xs text-indigo-900/80 dark:text-indigo-200/85">
                Simulate an AI chatbot fabricating "Home, About, Services, and Contact pages" and
                "Delivery within 2 weeks" to watch BriefReady automatically downgrade unquoted claims
                to <code className="font-mono font-semibold">Missing</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSimulateHallucination}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:shadow-md cursor-pointer"
            >
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Test Anti-Hallucination Guardrail</span>
            </button>
          </div>

          {simulatedEvents && (
            <div className="mt-3 space-y-2">
              {simulatedEvents.map((ev) => (
                <div
                  key={ev.id}
                  className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs ${
                    ev.action === 'DOWNGRADED_TO_MISSING'
                      ? 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                  }`}
                >
                  {ev.action === 'DOWNGRADED_TO_MISSING' ? (
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  )}
                  <div>
                    <div className="font-semibold">
                      [{ev.action}] {ev.category} — Claimed quote:{' '}
                      <span className="font-mono">"{ev.claimedQuote}"</span>
                    </div>
                    <div className="mt-0.5 opacity-90">{ev.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5 text-xs text-emerald-950 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-200">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="h-4 w-4 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            <span>Offline Deterministic Mode Active (Zero Data Transmission)</span>
          </div>
          <p className="mt-1 opacity-85">
            All parsing runs 100% locally in your browser. If an optional AI mode is ever enabled,
            BriefReady strips contact identifiers automatically ({redactionPreview.redactionCount}{' '}
            detected in current text) and validates every returned quote against the immutable source.
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-400">
              Strict Auditable JSON Output
            </h3>
            <CopyButton label="Copy JSON" copiedLabel="JSON Copied" getText={() => auditableJson} />
          </div>
          <pre className="max-h-72 overflow-auto rounded-2xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-emerald-300">
            {auditableJson}
          </pre>
        </div>
      </div>
    </dialog>
  );
}
