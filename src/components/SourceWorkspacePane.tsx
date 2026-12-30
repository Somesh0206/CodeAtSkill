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
  scanPulseKey: number;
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
  scanPulseKey,
  onDraftChange,
  onAnalyze,
  onSelectDemo,
  onSelectFindingFromSource,
}: SourceWorkspacePaneProps) {
  const [isEditingSource, setIsEditingSource] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<TextSegment | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const segmentRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const hasAnalyzedText = Boolean(analysis && analysis.rawText.trim().length > 0);
  const hasUnsavedDraftChanges =
    hasAnalyzedText && analysis!.rawText !== draftInput;

  // Trigger brief epistemic laser scan sweep whenever analysis runs
  useEffect(() => {
    if (scanPulseKey === 0) return;
    setIsScanning(true);
    const t = window.setTimeout(() => setIsScanning(false), 780);
    return () => window.clearTimeout(t);
  }, [scanPulseKey]);

  const segments = useMemo(() => {
    if (!analysis || !analysis.rawText) return [];
    return buildHighlightSegments(analysis.rawText, analysis.findings);
  }, [analysis]);

  const activeFinding: Finding | null = useMemo(() => {
    if (!analysis || !activeFindingId) return null;
    return analysis.findings.find((f) => f.id === activeFindingId) ?? null;
  }, [analysis, activeFindingId]);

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
      <div className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white/85 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/75 dark:shadow-black/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-300">
              Instant Demo Scenarios
            </h2>
          </div>
          <span className="text-[11px] text-slate-400 dark:text-slate-500">
            Zero-latency offline engine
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
                className={`group flex flex-col items-start rounded-2xl border p-3 text-left transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer ${
                  isActive
                    ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-violet-50/70 ring-1 ring-indigo-500/70 shadow-sm dark:border-indigo-400 dark:from-indigo-500/20 dark:to-violet-500/15 dark:ring-indigo-400/50'
                    : 'border-slate-200/80 bg-slate-50/70 hover:border-indigo-300/80 hover:bg-white dark:border-white/10 dark:bg-slate-950/50 dark:hover:border-indigo-400/40 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    {demo.title}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      isActive
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {demo.badge}
                  </span>
                </div>
                <span className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  {demo.channel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Source Input / Verification Card */}
      <div className="animate-fade-up relative flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 bg-white/85 shadow-lg shadow-slate-200/40 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/75 dark:shadow-black/30">
        {/* Epistemic Scan Laser Sweep Overlay */}
        {isScanning && (
          <div
            aria-hidden="true"
            className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-transparent via-indigo-500/25 to-emerald-400/30 border-b-2 border-indigo-400/80"
          />
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-white/10 dark:bg-slate-950/50">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {hasAnalyzedText && !isEditingSource
                ? 'Source Verification View'
                : 'Paste Raw Client Request'}
            </h2>
          </div>

          {hasAnalyzedText && (
            <div className="inline-flex rounded-xl border border-slate-200/90 bg-white p-0.5 text-xs dark:border-white/10 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setIsEditingSource(false)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  !isEditingSource
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Verified Quotes</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditingSource(true)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                  isEditingSource
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Edit Input</span>
              </button>
            </div>
          )}
        </div>

        {hasAnalyzedText && !isEditingSource ? (
          <div className="flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white/60 px-4 py-2 text-[11px] text-slate-600 dark:border-white/5 dark:bg-slate-900/40 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-500/25" />
                  <span>Confirmed evidence</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs border border-amber-400 bg-amber-500/25" />
                  <span>Unclear / vague term</span>
                </span>
              </div>
              <span className="text-slate-400 dark:text-slate-500">
                Click highlight to jump
              </span>
            </div>

            {/* Strictly React Text Nodes — Zero innerHTML */}
            <div
              className="max-h-[340px] overflow-y-auto px-4 py-4 text-[15px] leading-7 whitespace-pre-wrap text-slate-800 dark:text-slate-200"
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
                    ? 'bg-amber-200/80 text-amber-950 decoration-amber-500 decoration-wavy underline underline-offset-4 hover:bg-amber-300/80 dark:bg-amber-500/25 dark:text-amber-100 dark:decoration-amber-400 dark:hover:bg-amber-500/40'
                    : 'bg-emerald-200/70 text-emerald-950 border-b-2 border-emerald-500/80 hover:bg-emerald-300/70 dark:bg-emerald-500/20 dark:text-emerald-100 dark:border-emerald-400 dark:hover:bg-emerald-500/35';

                const activeClasses = isLinkedToActive
                  ? 'citation-active ring-2 ring-indigo-500 ring-offset-1 bg-indigo-200/90 text-indigo-950 dark:ring-offset-slate-900 dark:bg-indigo-500/45 dark:text-white'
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
                    className={`inline cursor-pointer rounded-xs px-0.5 text-left font-inherit transition-all focus-visible:outline-2 focus-visible:outline-indigo-500 ${colorClasses} ${activeClasses}`}
                    aria-label={`${seg.primaryStatus} citation: ${seg.text}. Click to inspect finding.`}
                  >
                    {seg.text}
                  </button>
                );
              })}
            </div>

            {/* Live Citation Inspector Strip */}
            <div className="border-t border-slate-200/80 bg-slate-50/80 px-4 py-3 dark:border-white/10 dark:bg-slate-950/60">
              {inspectedFindings.length > 0 ? (
                <div className="space-y-2">
                  {inspectedFindings.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                    >
                      {f.status === 'Confirmed' ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {f.category}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              f.status === 'Confirmed'
                                ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-500/15 text-amber-900 dark:text-amber-300'
                            }`}
                          >
                            {f.status}
                          </span>
                          {f.startIndex !== null && f.endIndex !== null && (
                            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              chars [{f.startIndex}:{f.endIndex}]
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-slate-600 dark:text-slate-400">{f.summary}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Quote className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  <span>
                    Hover or click any highlighted quote—or click a finding card—to inspect exact
                    character offsets.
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
              onChange={(e) => onDraftChange(e.target.value.slice(0, MAX_INPUT_CHARS))}
              onKeyDown={handleKeyDown}
              rows={8}
              placeholder='Paste a client WhatsApp message, Slack DM, or email here... e.g. "Build a modern website quickly."'
              className="w-full resize-y rounded-2xl border border-slate-300/90 bg-white p-3.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none dark:border-white/15 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">
                  {draftInput.length.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
                </span>
                <span className="hidden text-slate-300 sm:inline dark:text-slate-700">•</span>
                <span className="hidden sm:inline">Ctrl+Enter to analyse</span>
              </div>

              <div className="flex items-center gap-2">
                {hasAnalyzedText && isEditingSource && (
                  <button
                    type="button"
                    onClick={() => setIsEditingSource(false)}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/30 transition-all hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500 cursor-pointer"
                >
                  <ScanSearch className="h-4 w-4" aria-hidden="true" />
                  <span>Analyse Request</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {hasUnsavedDraftChanges && !isEditingSource && (
          <div className="flex items-center justify-between border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-200">
            <span>Input text changed since last analysis.</span>
            <button
              type="button"
              onClick={() => onAnalyze()}
              className="font-semibold underline hover:opacity-80 cursor-pointer"
            >
              Re-analyse now
            </button>
          </div>
        )}
      </div>

      {/* Deterministic Ambiguity Radar Panel */}
      {analysis && analysis.rawText.trim().length > 0 && (
        <div className="animate-fade-up rounded-3xl border border-slate-200/80 bg-white/85 p-4 shadow-lg shadow-slate-200/40 backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/75 dark:shadow-black/30">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <h3 className="text-xs font-bold tracking-wider text-slate-700 uppercase dark:text-slate-300">
                Deterministic Ambiguity Radar
              </h3>
            </div>
            <span className="rounded-full border border-amber-200/80 bg-amber-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-800 dark:border-amber-500/30 dark:text-amber-300">
              {analysis.vagueTerms.length}{' '}
              {analysis.vagueTerms.length === 1 ? 'vague term' : 'vague terms'}
            </span>
          </div>

          {analysis.vagueTerms.length === 0 ? (
            <p className="mt-2 text-xs text-emerald-700 dark:text-emerald-400">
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
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs transition-all hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-900 ring-1 ring-indigo-500 dark:border-indigo-400 dark:text-indigo-200'
                        : 'border-amber-300/70 bg-amber-500/10 text-amber-950 hover:bg-amber-500/20 dark:border-amber-500/30 dark:text-amber-200'
                    }`}
                  >
                    <span className="font-mono font-semibold">"{vt.term}"</span>
                    <span className="rounded-md bg-white/80 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-slate-950/60 dark:text-amber-300">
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
