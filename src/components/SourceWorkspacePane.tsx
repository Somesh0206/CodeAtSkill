import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  ScanSearch,
  AlertTriangle,
  CheckCircle2,
  Quote,
  FileText,
  Pencil,
  Eye,
} from 'lucide-react';
import { DEMO_SCENARIOS, MAX_INPUT_CHARS } from '../data/demoRequests';
import type { Finding, ScopingAnalysis } from '../types/brief';
import { buildHighlightSegments, type TextSegment } from '../utils/highlightSegments';

interface SourceWorkspacePaneProps {
  draftInput: string;
  analysis: ScopingAnalysis | null;
  activeDemoId: string | null;
  activeFindingId: string | null;
  onDraftChange: (value: string) => void;
  onAnalyze: (text?: string) => void;
  onSelectDemo: (demoId: string) => void;
  onSelectFindingFromSource: (findingId: string) => void;
}

export function SourceWorkspacePane({
  draftInput,
  analysis,
  activeDemoId,
  activeFindingId,
  onDraftChange,
  onAnalyze,
  onSelectDemo,
  onSelectFindingFromSource,
}: SourceWorkspacePaneProps) {
  const [isEditingSource, setIsEditingSource] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<TextSegment | null>(null);
  const segmentRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const hasAnalyzedText = Boolean(analysis && analysis.rawText.trim().length > 0);
  const hasUnsavedDraftChanges =
    hasAnalyzedText && analysis!.rawText !== draftInput;

  const segments = useMemo(() => {
    if (!analysis || !analysis.rawText) return [];
    return buildHighlightSegments(analysis.rawText, analysis.findings);
  }, [analysis]);

  const activeFinding: Finding | null = useMemo(() => {
    if (!analysis || !activeFindingId) return null;
    return analysis.findings.find((f) => f.id === activeFindingId) ?? null;
  }, [analysis, activeFindingId]);

  // Bidirectional scroll-to-citation when a Finding card is clicked in the right pane
  useEffect(() => {
    if (!activeFindingId || !segments.length) return;
    const targetSeg = segments.find((seg) =>
      seg.findings.some((f) => f.id === activeFindingId)
    );
    if (!targetSeg) return;
    const el = segmentRefs.current[targetSeg.id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeFindingId, segments]);

  const inspectedFindings = hoveredSegment?.findings.length
    ? hoveredSegment.findings
    : activeFinding && activeFinding.exactQuote
      ? [activeFinding]
      : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onAnalyze();
      setIsEditingSource(false);
    }
  };

  return (
    <section
      aria-label="Client Request Source Verification Pane"
      className="flex flex-col gap-4"
    >
      {/* Demo Scenario Loader */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 className="text-xs font-semibold tracking-wider text-slate-600 uppercase">
              Load Built-in Demo Scenario
            </h2>
          </div>
          <span className="text-[11px] text-slate-400">
            Instant offline test cases
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_SCENARIOS.map((demo) => {
            const isActive = activeDemoId === demo.id;
            return (
              <button
                key={demo.id}
                type="button"
                onClick={() => {
                  onSelectDemo(demo.id);
                  setIsEditingSource(false);
                }}
                className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-indigo-600 cursor-pointer ${
                  isActive
                    ? 'border-indigo-500 bg-indigo-50/70 ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-900">
                    {demo.title}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {demo.badge}
                  </span>
                </div>
                <span className="mt-1 text-[11px] text-slate-500">
                  {demo.channel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Source Input / Verification Card */}
      <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              {hasAnalyzedText && !isEditingSource
                ? 'Source Verification View (Immutable Original)'
                : 'Paste Raw Client Request'}
            </h2>
          </div>

          {hasAnalyzedText && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setIsEditingSource(false)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  !isEditingSource
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verified Quotes</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditingSource(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  isEditingSource
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Input</span>
              </button>
            </div>
          )}
        </div>

        {/* Either Source Verification View OR Raw Textarea */}
        {hasAnalyzedText && !isEditingSource ? (
          <div className="flex flex-col">
            {/* Highlight Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-4 py-2 text-[11px] text-slate-600">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-100" />
                  <span>Confirmed evidence</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-100" />
                  <span>Unclear / vague term</span>
                </span>
              </div>
              <span className="text-slate-400">
                Click any highlight to jump to finding
              </span>
            </div>

            {/* Verbatim Highlighted Text (Strictly React Text Nodes — Zero innerHTML) */}
            <div
              className="max-h-[340px] overflow-y-auto px-4 py-4 text-[15px] leading-7 whitespace-pre-wrap text-slate-800"
              aria-label="Original pasted wording with highlighted citations"
            >
              {segments.map((seg) => {
                if (seg.primaryStatus === 'Plain') {
                  return <span key={seg.id}>{seg.text}</span>;
                }

                const isLinkedToActive =
                  activeFindingId !== null &&
                  seg.findings.some((f) => f.id === activeFindingId);

                const primaryFinding =
                  seg.findings.find((f) => f.status === 'Unclear') ?? seg.findings[0];

                const colorClasses =
                  seg.primaryStatus === 'Unclear'
                    ? 'bg-amber-100/90 text-amber-950 decoration-amber-500 decoration-wavy underline underline-offset-4 hover:bg-amber-200'
                    : 'bg-emerald-100/85 text-emerald-950 border-b-2 border-emerald-400 hover:bg-emerald-200/80';

                const activeClasses = isLinkedToActive
                  ? 'citation-active ring-2 ring-indigo-600 ring-offset-1 bg-indigo-100 text-indigo-950'
                  : '';

                return (
                  <button
                    key={seg.id}
                    ref={(el) => {
                      segmentRefs.current[seg.id] = el;
                    }}
                    type="button"
                    onClick={() => onSelectFindingFromSource(primaryFinding.id)}
                    onMouseEnter={() => setHoveredSegment(seg)}
                    onMouseLeave={() => setHoveredSegment(null)}
                    onFocus={() => setHoveredSegment(seg)}
                    onBlur={() => setHoveredSegment(null)}
                    className={`inline cursor-pointer rounded-xs px-0.5 text-left font-inherit transition-all focus-visible:outline-2 focus-visible:outline-indigo-600 ${colorClasses} ${activeClasses}`}
                    aria-label={`${seg.primaryStatus} citation: ${seg.text}. Click to inspect finding.`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>

            {/* Live Citation Inspector Tooltip Strip */}
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-3">
              {inspectedFindings.length > 0 ? (
                <div className="space-y-2">
                  {inspectedFindings.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-start gap-2 text-xs text-slate-700"
                    >
                      {f.status === 'Confirmed' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {f.category}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              f.status === 'Confirmed'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {f.status}
                          </span>
                          {f.startIndex !== null && f.endIndex !== null && (
                            <span className="font-mono text-[10px] text-slate-500">
                              chars [{f.startIndex}:{f.endIndex}]
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-slate-600">{f.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Quote className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <span>
                    Hover or click any highlighted quote above—or click any finding card on the
                    right—to verify exact character offsets.
                  </span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4">
            <label htmlFor="raw-request-input" className="sr-only">
              Paste raw client email, chat message, or meeting note
            </label>
            <textarea
              id="raw-request-input"
              value={draftInput}
              onChange={(e) => {
                const next = e.target.value.slice(0, MAX_INPUT_CHARS);
                onDraftChange(next);
              }}
              onKeyDown={handleKeyDown}
              rows={8}
              placeholder='Paste a client WhatsApp message, Slack DM, or email here... e.g. "Build a modern website quickly."'
              className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono">
                  {draftInput.length.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
                </span>
                <span className="hidden text-slate-300 sm:inline">•</span>
                <span className="hidden sm:inline">Press Ctrl+Enter to analyse</span>
              </div>

              <div className="flex items-center gap-2">
                {hasAnalyzedText && isEditingSource && (
                  <button
                    type="button"
                    onClick={() => setIsEditingSource(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onAnalyze();
                    setIsEditingSource(false);
                  }}
                  disabled={!draftInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer"
                >
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  <span>Analyse Request</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {hasUnsavedDraftChanges && !isEditingSource && (
          <div className="flex items-center justify-between border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
            <span>Input text changed since last analysis.</span>
            <button
              type="button"
              onClick={() => onAnalyze()}
              className="font-semibold underline hover:text-amber-950 cursor-pointer"
            >
              Re-analyse now
            </button>
          </div>
        )}
      </div>

      {/* Deterministic Ambiguity Radar Panel */}
      {analysis && analysis.rawText.trim().length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h3 className="text-xs font-semibold tracking-wider text-slate-700 uppercase">
                Deterministic Ambiguity Radar
              </h3>
            </div>
            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800 border border-amber-200">
              {analysis.vagueTerms.length}{' '}
              {analysis.vagueTerms.length === 1 ? 'vague term' : 'vague terms'}
            </span>
          </div>

          {analysis.vagueTerms.length === 0 ? (
            <p className="mt-2 text-xs text-emerald-700">
              Zero subjective trap modifiers detected in the pasted text.
            </p>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {analysis.vagueTerms.map((vt, idx) => {
                const matchingFinding = analysis.findings.find(
                  (f) => f.startIndex === vt.startIndex && f.endIndex === vt.endIndex
                );
                const isSelected =
                  matchingFinding !== undefined && matchingFinding.id === activeFindingId;

                return (
                  <button
                    key={`${vt.startIndex}-${idx}`}
                    type="button"
                    onClick={() => {
                      if (matchingFinding) {
                        setIsEditingSource(false);
                        onSelectFindingFromSource(matchingFinding.id);
                      }
                    }}
                    title={vt.reason}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-500'
                        : 'border-amber-200 bg-amber-50/70 text-amber-950 hover:bg-amber-100'
                    }`}
                  >
                    <span className="font-mono font-semibold">"{vt.term}"</span>
                    <span className="rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                      {vt.vagueClass}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
