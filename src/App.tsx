import { useCallback, useEffect, useState } from 'react';
import {
  ListChecks,
  FileSpreadsheet,
  MessageCircleQuestion,
  ScanSearch,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { DEMO_SCENARIOS } from './data/demoRequests';
import {
  analyzeClientRequest,
  recalculateAfterUserOverride,
} from './engine/extractor';
import type { AssistantAction } from './engine/assistantBrain';
import type {
  BriefSection,
  ScopingAnalysis,
  ScopingDimensionId,
} from './types/brief';
import {
  copyTextToClipboard,
  downloadMarkdownFile,
  formatBriefAsMarkdown,
  formatChecklistAsMarkdown,
  formatClientQuestions,
} from './utils/clipboard';
import {
  clearProjectHistory,
  deleteHistoryEntry,
  loadProjectHistory,
  saveToProjectHistory,
  type HistoryEntry,
} from './utils/history';
import {
  clearPersistedWorkspace,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from './utils/storage';
import { useTheme } from './hooks/useTheme';
import { Navbar, type AppView } from './components/Navbar';
import { SourceWorkspacePane } from './components/SourceWorkspacePane';
import { ClarityScoreCard } from './components/ClarityScoreCard';
import { FindingsTab } from './components/FindingsTab';
import { BriefChecklistTab } from './components/BriefChecklistTab';
import { QuestionsTab } from './components/QuestionsTab';
import { RevisionDiffView } from './components/RevisionDiffView';
import { HistoryView } from './components/HistoryView';
import { AuditJsonModal } from './components/AuditJsonModal';
import { LoadingScreen } from './components/LoadingScreen';
import { PrintableSummary } from './components/PrintableSummary';
import { BriefAssistantOrb } from './components/BriefAssistantOrb';
import { ToastRegion, type ToastMessage } from './components/ToastRegion';

type RightTab = 'findings' | 'brief' | 'questions';

function getInitialWorkspace(): {
  draftInput: string;
  analysis: ScopingAnalysis | null;
  activeDemoId: string | null;
} {
  const saved = loadPersistedWorkspace();
  if (saved && typeof saved.draftInput === 'string') {
    return saved;
  }
  const benchmark = DEMO_SCENARIOS[0];
  return {
    draftInput: benchmark.rawText,
    analysis: analyzeClientRequest(benchmark.rawText),
    activeDemoId: benchmark.id,
  };
}

export function App() {
  const { theme, setTheme, toggleTheme } = useTheme();
  const initial = getInitialWorkspace();
  const [activeView, setActiveView] = useState<AppView>('workspace');
  const [draftInput, setDraftInput] = useState<string>(initial.draftInput);
  const [analysis, setAnalysis] = useState<ScopingAnalysis | null>(initial.analysis);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(initial.activeDemoId);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadProjectHistory());
  const [activeTab, setActiveTab] = useState<RightTab>('findings');
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [scanPulseKey, setScanPulseKey] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    savePersistedWorkspace({ draftInput, analysis, activeDemoId });
  }, [draftInput, analysis, activeDemoId]);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleAnalyze = useCallback(
    (overrideText?: string) => {
      const textToAnalyze = overrideText ?? draftInput;
      if (overrideText !== undefined) {
        setDraftInput(overrideText);
        setActiveDemoId(null);
      }
      const result = analyzeClientRequest(textToAnalyze);
      setAnalysis(result);
      setActiveFindingId(null);
      setScanPulseKey((k) => k + 1);
      if (textToAnalyze.trim()) {
        setHistory(saveToProjectHistory(result));
        notify(
          `Analysed locally: ${result.scoreBreakdown.confirmedDimensions} confirmed, ${result.scoreBreakdown.unclearDimensions} unclear, ${result.scoreBreakdown.missingDimensions} missing.`,
          'info'
        );
      }
    },
    [draftInput, notify]
  );

  const handleSelectDemo = useCallback(
    (demoId: string) => {
      const demo = DEMO_SCENARIOS.find((d) => d.id === demoId);
      if (!demo) return;
      setDraftInput(demo.rawText);
      setActiveDemoId(demo.id);
      const result = analyzeClientRequest(demo.rawText);
      setAnalysis(result);
      setActiveFindingId(null);
      setScanPulseKey((k) => k + 1);
      notify(`Loaded "${demo.title}" (Clarity Score: ${result.clarityScore}/100).`, 'info');
    },
    [notify]
  );

  const handleSaveCurrentToHistory = useCallback(() => {
    if (!analysis || !analysis.rawText.trim()) return;
    const updated = saveToProjectHistory(analysis);
    setHistory(updated);
    notify('Saved current scoping brief to your local Project History.', 'success');
  }, [analysis, notify]);

  const handleExportMarkdownFromNav = useCallback(() => {
    if (!analysis || !analysis.rawText.trim()) return;
    const md = formatBriefAsMarkdown(analysis, analysis.briefSections, analysis.checklist);
    downloadMarkdownFile(`briefready-${analysis.requestId}.md`, md);
    notify('Downloaded Markdown brief (.md).', 'success');
  }, [analysis, notify]);

  const handleAdoptCombinedRequest = useCallback(
    (combinedAnalysis: ScopingAnalysis) => {
      setDraftInput(combinedAnalysis.rawText);
      setAnalysis(combinedAnalysis);
      setActiveDemoId(null);
      setActiveFindingId(null);
      setScanPulseKey((k) => k + 1);
      setHistory(saveToProjectHistory(combinedAnalysis, 'Revised Client Scope'));
      setActiveView('workspace');
      setActiveTab('findings');
      notify(
        `Adopted upgraded scope into Workspace! Clarity Score is now ${combinedAnalysis.clarityScore}/100.`,
        'success'
      );
    },
    [notify]
  );

  const handleLoadHistoryEntry = useCallback(
    (entry: HistoryEntry) => {
      setDraftInput(entry.rawText);
      setActiveDemoId(null);
      const result = analyzeClientRequest(entry.rawText);
      setAnalysis(result);
      setActiveFindingId(null);
      setScanPulseKey((k) => k + 1);
      setActiveView('workspace');
      notify(`Reopened "${entry.title}" in Workspace.`, 'info');
    },
    [notify]
  );

  const handleDraftChange = (val: string) => {
    setDraftInput(val);
    setActiveDemoId(null);
  };

  const handleClearAll = () => {
    clearPersistedWorkspace();
    setDraftInput('');
    setAnalysis(null);
    setActiveDemoId(null);
    setActiveFindingId(null);
    notify('Cleared current request and wiped local draft storage.', 'info');
  };

  const handleSelectFindingFromSource = (findingId: string) => {
    setActiveFindingId(findingId);
    setActiveTab('findings');
  };

  const handleSelectDimensionFromRadar = (dimensionId: ScopingDimensionId) => {
    if (!analysis) return;
    const match =
      analysis.findings.find((f) => f.dimensionId === dimensionId && f.status !== 'Missing') ??
      analysis.findings.find((f) => f.dimensionId === dimensionId);
    if (match) {
      setActiveFindingId(match.id);
      setActiveTab('findings');
    }
  };

  const handleOverrideFinding = useCallback(
    (findingId: string, verifiedNote: string) => {
      if (!analysis) return;
      const updatedFindings = analysis.findings.map((f) => {
        if (f.id !== findingId) return f;
        return {
          ...f,
          status: 'Confirmed' as const,
          summary: verifiedNote,
          isUserOverridden: true,
          userNote: verifiedNote,
        };
      });
      const next = recalculateAfterUserOverride(analysis, updatedFindings);
      setAnalysis(next);
      notify(
        `Marked confirmed with offline context. Clarity Score updated to ${next.clarityScore}/100.`,
        'success'
      );
    },
    [analysis, notify]
  );

  const handleRevertOverride = (findingId: string) => {
    if (!analysis) return;
    const fresh = analyzeClientRequest(analysis.rawText);
    const freshTarget = fresh.findings.find((f) => f.id === findingId);
    const updatedFindings = analysis.findings.map((f) => {
      if (f.id !== findingId) return f;
      if (freshTarget) return freshTarget;
      return {
        ...f,
        status: 'Missing' as const,
        isUserOverridden: false,
        userNote: undefined,
      };
    });
    const next = recalculateAfterUserOverride(analysis, updatedFindings);
    setAnalysis(next);
    notify('Reverted offline override back to deterministic source classification.', 'info');
  };

  const handleAssistantAction = useCallback(
    (action: AssistantAction) => {
      switch (action.type) {
        case 'SET_THEME':
          setTheme(action.theme);
          break;
        case 'TOGGLE_THEME':
          toggleTheme();
          break;
        case 'LOAD_DEMO':
          handleSelectDemo(action.demoId);
          setActiveView('workspace');
          break;
        case 'ANALYZE_TEXT':
          handleAnalyze(action.text);
          setActiveView('workspace');
          setActiveTab('findings');
          break;
        case 'SWITCH_TAB':
          setActiveView('workspace');
          setActiveTab(action.tab);
          break;
        case 'OPEN_AUDIT':
          setIsAuditOpen(true);
          break;
        case 'COPY_QUESTIONS':
          if (analysis) {
            void copyTextToClipboard(
              formatClientQuestions(analysis.clientQuestions, action.tone)
            ).then((ok) =>
              notify(
                ok ? `Copied client questions (${action.tone} mode).` : 'Clipboard copy failed.',
                ok ? 'success' : 'warning'
              )
            );
          }
          break;
        case 'COPY_BRIEF':
          if (analysis) {
            void copyTextToClipboard(
              formatBriefAsMarkdown(analysis, analysis.briefSections, analysis.checklist)
            ).then((ok) =>
              notify(
                ok ? 'Copied editable brief to clipboard.' : 'Clipboard copy failed.',
                ok ? 'success' : 'warning'
              )
            );
          }
          break;
        case 'COPY_CHECKLIST':
          if (analysis) {
            void copyTextToClipboard(formatChecklistAsMarkdown(analysis.checklist)).then((ok) =>
              notify(
                ok ? 'Copied checklist to clipboard.' : 'Clipboard copy failed.',
                ok ? 'success' : 'warning'
              )
            );
          }
          break;
        case 'OVERRIDE_DIMENSION':
          if (analysis) {
            const target = analysis.findings.find(
              (f) => f.dimensionId === action.dimensionId && f.status !== 'Confirmed'
            );
            if (target) {
              handleOverrideFinding(target.id, action.note);
              setActiveView('workspace');
              setActiveTab('findings');
              setActiveFindingId(target.id);
            }
          }
          break;
      }
    },
    [
      analysis,
      handleAnalyze,
      handleOverrideFinding,
      handleSelectDemo,
      notify,
      setTheme,
      toggleTheme,
    ]
  );

  const handleUpdateBriefSection = (
    dimensionId: BriefSection['dimensionId'],
    content: string
  ) => {
    if (!analysis) return;
    const looksUnresolved = /to be confirmed/i.test(content) || !content.trim();
    const updatedSections = analysis.briefSections.map((sec) => {
      if (sec.dimensionId !== dimensionId) return sec;
      return {
        ...sec,
        content,
        isUserEdited: true,
        isResolved: !looksUnresolved,
        status: !looksUnresolved
          ? ('Confirmed' as const)
          : sec.status === 'Confirmed'
            ? ('Unclear' as const)
            : sec.status,
      };
    });
    setAnalysis({ ...analysis, briefSections: updatedSections });
  };

  const handleToggleChecklistItem = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      checklist: analysis.checklist.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    });
  };

  const handleUpdateChecklistText = (id: string, text: string) => {
    if (!analysis) return;
    const isTbc = /to be confirmed/i.test(text);
    setAnalysis({
      ...analysis,
      checklist: analysis.checklist.map((item) =>
        item.id === id
          ? { ...item, text, status: isTbc ? 'To be confirmed' : 'Confirmed' }
          : item
      ),
    });
  };

  const handleAddChecklistItem = (text: string) => {
    if (!analysis) return;
    const isTbc = /to be confirmed/i.test(text);
    setAnalysis({
      ...analysis,
      checklist: [
        ...analysis.checklist,
        {
          id: `chk-${Date.now().toString(36)}`,
          text,
          status: isTbc ? 'To be confirmed' : 'Confirmed',
          checked: false,
          dimensionId: 'core_features',
          sourceQuote: null,
        },
      ],
    });
  };

  const handleDeleteChecklistItem = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      checklist: analysis.checklist.filter((item) => item.id !== id),
    });
  };

  const handleToggleQuestion = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      clientQuestions: analysis.clientQuestions.map((q) =>
        q.id === id ? { ...q, included: !q.included } : q
      ),
    });
  };

  const handleUpdateQuestionText = (id: string, text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      clientQuestions: analysis.clientQuestions.map((q) =>
        q.id === id ? { ...q, text } : q
      ),
    });
  };

  const handleMoveQuestion = (id: string, direction: 'up' | 'down') => {
    if (!analysis) return;
    const list = [...analysis.clientQuestions];
    const idx = list.findIndex((q) => q.id === id);
    if (idx === -1) return;
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    setAnalysis({ ...analysis, clientQuestions: list });
  };

  const handleDeleteQuestion = (id: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      clientQuestions: analysis.clientQuestions.filter((q) => q.id !== id),
    });
  };

  const handleAddQuestion = (text: string) => {
    if (!analysis) return;
    setAnalysis({
      ...analysis,
      clientQuestions: [
        ...analysis.clientQuestions,
        {
          id: `q-${Date.now().toString(36)}`,
          dimensionId: 'core_features',
          priority: 'Medium',
          text,
          sourceQuote: null,
          included: true,
        },
      ],
    });
  };

  const hasAnalyzedContent = Boolean(analysis && analysis.rawText.trim().length > 0);
  const includedQuestionCount =
    analysis?.clientQuestions.filter((q) => q.included).length ?? 0;

  return (
    <div className="bg-dot-grid relative min-h-screen overflow-x-clip bg-slate-50 text-slate-900 transition-colors duration-300 dark:bg-slate-950 dark:text-slate-100">
      {/* Subtle, Calm Ambient Aurora Glow */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-0 overflow-hidden"
      >
        <div className="animate-mesh-slow absolute -top-40 -left-24 h-[440px] w-[440px] rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-600/14" />
        <div className="animate-mesh-delayed absolute top-1/3 -right-28 h-[380px] w-[380px] rounded-full bg-emerald-400/10 blur-3xl dark:bg-emerald-500/10" />
      </div>

      {showSplash && <LoadingScreen onComplete={() => setShowSplash(false)} />}

      <Navbar
        activeView={activeView}
        analysis={analysis}
        historyCount={history.length}
        theme={theme}
        onSelectView={setActiveView}
        onToggleTheme={toggleTheme}
        onOpenAssistant={() => setIsAssistantOpen(true)}
        onOpenAudit={() => setIsAuditOpen(true)}
        onExportMarkdown={handleExportMarkdownFromNav}
        onSaveToHistory={handleSaveCurrentToHistory}
        onPrint={() => window.print()}
        onClearAll={handleClearAll}
        onReplayIntro={() => setShowSplash(true)}
        onSelectDemo={handleSelectDemo}
      />

      <main className="no-print relative z-10 mx-auto max-w-[1400px] px-4 pt-5 pb-28 sm:px-6">
        {activeView === 'workspace' && (
          <>
            {/* Minimal Guided Workflow Progress Bar */}
            <div className="mb-5 hidden flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/75 px-4 py-2 text-xs text-slate-500 backdrop-blur-md md:flex dark:border-white/8 dark:bg-slate-900/60 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    hasAnalyzedContent
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-indigo-700 dark:text-indigo-300'
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/12 font-mono text-[10px] font-bold">
                    1
                  </span>
                  Paste or pick request
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-700" />
                <button
                  type="button"
                  onClick={() => setActiveTab('findings')}
                  className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                    activeTab === 'findings'
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/12 font-mono text-[10px] font-bold">
                    2
                  </span>
                  Verify quoted evidence
                </button>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-700" />
                <button
                  type="button"
                  onClick={() => setActiveTab('questions')}
                  className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                    activeTab === 'brief' || activeTab === 'questions'
                      ? 'text-indigo-700 dark:text-indigo-300'
                      : 'hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-500/12 font-mono text-[10px] font-bold">
                    3
                  </span>
                  Copy Brief or Client Questions
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveView('diff')}
                className="font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
              >
                Got a client reply? Compare in Revision Diff →
              </button>
            </div>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* LEFT PANE: Immutable Source Verification Workspace */}
              <div className="lg:col-span-5 lg:sticky lg:top-20">
                <SourceWorkspacePane
                  draftInput={draftInput}
                  analysis={analysis}
                  activeDemoId={activeDemoId}
                  activeFindingId={activeFindingId}
                  scanPulseKey={scanPulseKey}
                  onDraftChange={handleDraftChange}
                  onAnalyze={handleAnalyze}
                  onSelectDemo={handleSelectDemo}
                  onSelectFindingFromSource={handleSelectFindingFromSource}
                />
              </div>

              {/* RIGHT PANE: Structured Scoping Analysis, Brief & Client Questions */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                {hasAnalyzedContent && analysis ? (
                  <>
                    <ClarityScoreCard
                      breakdown={analysis.scoreBreakdown}
                      findings={analysis.findings}
                      onSelectDimension={handleSelectDimensionFromRadar}
                    />

                    {/* Workspace Navigation Tabs */}
                    <div className="animate-fade-up overflow-hidden rounded-3xl border border-slate-200/85 bg-white/90 shadow-sm backdrop-blur-xl transition-colors dark:border-white/10 dark:bg-slate-900/80">
                      <div
                        role="tablist"
                        aria-label="Scoping workspace sections"
                        className="flex flex-wrap border-b border-slate-200/80 bg-slate-50/70 px-2 pt-2 dark:border-white/10 dark:bg-slate-950/50"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'findings'}
                          onClick={() => setActiveTab('findings')}
                          className={`inline-flex items-center gap-1.5 rounded-t-2xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === 'findings'
                              ? 'border-indigo-600 bg-white text-indigo-700 dark:border-indigo-400 dark:bg-slate-900 dark:text-indigo-300'
                              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <ListChecks className="h-4 w-4" aria-hidden="true" />
                          <span>Findings &amp; Citations</span>
                          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700 dark:bg-white/10 dark:text-slate-300">
                            {analysis.findings.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'brief'}
                          onClick={() => setActiveTab('brief')}
                          className={`inline-flex items-center gap-1.5 rounded-t-2xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === 'brief'
                              ? 'border-indigo-600 bg-white text-indigo-700 dark:border-indigo-400 dark:bg-slate-900 dark:text-indigo-300'
                              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                          <span>Brief, Exclusions &amp; Checklist</span>
                        </button>

                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab === 'questions'}
                          onClick={() => setActiveTab('questions')}
                          className={`inline-flex items-center gap-1.5 rounded-t-2xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                            activeTab === 'questions'
                              ? 'border-indigo-600 bg-white text-indigo-700 dark:border-indigo-400 dark:bg-slate-900 dark:text-indigo-300'
                              : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                          }`}
                        >
                          <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                          <span>Client Questions</span>
                          <span className="rounded-full bg-indigo-500/12 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-300">
                            {includedQuestionCount}
                          </span>
                        </button>
                      </div>

                      <div className="p-4 sm:p-5">
                        {activeTab === 'findings' && (
                          <FindingsTab
                            findings={analysis.findings}
                            activeFindingId={activeFindingId}
                            onSelectFinding={(id) => setActiveFindingId(id)}
                            onOverrideFinding={handleOverrideFinding}
                            onRevertOverride={handleRevertOverride}
                          />
                        )}

                        {activeTab === 'brief' && (
                          <BriefChecklistTab
                            analysis={analysis}
                            briefSections={analysis.briefSections}
                            checklist={analysis.checklist}
                            onUpdateBriefSection={handleUpdateBriefSection}
                            onToggleChecklistItem={handleToggleChecklistItem}
                            onUpdateChecklistText={handleUpdateChecklistText}
                            onAddChecklistItem={handleAddChecklistItem}
                            onDeleteChecklistItem={handleDeleteChecklistItem}
                            onNotify={notify}
                          />
                        )}

                        {activeTab === 'questions' && (
                          <QuestionsTab
                            questions={analysis.clientQuestions}
                            onToggleQuestion={handleToggleQuestion}
                            onUpdateQuestionText={handleUpdateQuestionText}
                            onMoveQuestion={handleMoveQuestion}
                            onDeleteQuestion={handleDeleteQuestion}
                            onAddQuestion={handleAddQuestion}
                            onOpenRevisionDiff={() => setActiveView('diff')}
                            onNotify={notify}
                          />
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="animate-fade-up flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/80 px-6 py-16 text-center backdrop-blur-xl dark:border-white/15 dark:bg-slate-900/60">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                      <ScanSearch className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                      Paste or dictate a client request to inspect scope without guesswork
                    </h2>
                    <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
                      BriefReady extracts only verifiable facts with verbatim character quotes, flags
                      subjective trap words, and leaves unresolved dimensions clearly marked{' '}
                      <strong className="text-rose-700 dark:text-rose-300">To be confirmed</strong>.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectDemo('vague-website')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Try Benchmark: &ldquo;Build a modern website quickly.&rdquo;</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {activeView === 'diff' && (
          <RevisionDiffView
            initialRequest={analysis?.rawText ?? draftInput}
            onAdoptCombinedRequest={handleAdoptCombinedRequest}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            history={history}
            canSaveCurrent={hasAnalyzedContent}
            onSaveCurrent={handleSaveCurrentToHistory}
            onLoadEntry={handleLoadHistoryEntry}
            onDeleteEntry={(id) => {
              setHistory(deleteHistoryEntry(id));
              notify('Removed brief from local history.', 'info');
            }}
            onClearHistory={() => {
              setHistory(clearProjectHistory());
              notify('Cleared local project history archive.', 'info');
            }}
          />
        )}
      </main>

      {/* Siri / Google Assistant Floating Voice & Chat Orb */}
      <BriefAssistantOrb
        analysis={analysis}
        theme={theme}
        isOpen={isAssistantOpen}
        onToggleOpen={setIsAssistantOpen}
        onExecuteAction={handleAssistantAction}
      />

      <PrintableSummary analysis={analysis} />

      <AuditJsonModal
        isOpen={isAuditOpen}
        analysis={analysis}
        onClose={() => setIsAuditOpen(false)}
      />

      <ToastRegion toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
