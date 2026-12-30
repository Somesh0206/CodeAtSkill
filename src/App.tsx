import { useCallback, useEffect, useState } from 'react';
import {
  ListChecks,
  FileSpreadsheet,
  MessageCircleQuestion,
  ScanSearch,
  ShieldCheck,
} from 'lucide-react';
import { DEMO_SCENARIOS } from './data/demoRequests';
import {
  analyzeClientRequest,
  recalculateAfterUserOverride,
} from './engine/extractor';
import type { BriefSection, ScopingAnalysis } from './types/brief';
import {
  clearPersistedWorkspace,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from './utils/storage';
import { Header } from './components/Header';
import { SourceWorkspacePane } from './components/SourceWorkspacePane';
import { ClarityScoreCard } from './components/ClarityScoreCard';
import { FindingsTab } from './components/FindingsTab';
import { BriefChecklistTab } from './components/BriefChecklistTab';
import { QuestionsTab } from './components/QuestionsTab';
import { AuditJsonModal } from './components/AuditJsonModal';
import { LoadingScreen } from './components/LoadingScreen';
import { PrintableSummary } from './components/PrintableSummary';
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
  const initial = getInitialWorkspace();
  const [draftInput, setDraftInput] = useState<string>(initial.draftInput);
  const [analysis, setAnalysis] = useState<ScopingAnalysis | null>(initial.analysis);
  const [activeDemoId, setActiveDemoId] = useState<string | null>(initial.activeDemoId);
  const [activeTab, setActiveTab] = useState<RightTab>('findings');
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist workspace safely to browser localStorage (Section 5.2)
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

  const handleAnalyze = (overrideText?: string) => {
    const textToAnalyze = overrideText ?? draftInput;
    const result = analyzeClientRequest(textToAnalyze);
    setAnalysis(result);
    setActiveFindingId(null);
    if (textToAnalyze.trim()) {
      notify(
        `Analysed locally: ${result.scoreBreakdown.confirmedDimensions} confirmed, ${result.scoreBreakdown.unclearDimensions} unclear, ${result.scoreBreakdown.missingDimensions} missing.`,
        'info'
      );
    }
  };

  const handleSelectDemo = (demoId: string) => {
    const demo = DEMO_SCENARIOS.find((d) => d.id === demoId);
    if (!demo) return;
    setDraftInput(demo.rawText);
    setActiveDemoId(demo.id);
    const result = analyzeClientRequest(demo.rawText);
    setAnalysis(result);
    setActiveFindingId(null);
    notify(`Loaded "${demo.title}" scenario (Clarity Score: ${result.clarityScore}/100).`, 'info');
  };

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
    notify('Cleared current request and wiped local browser storage.', 'info');
  };

  const handleSelectFindingFromSource = (findingId: string) => {
    setActiveFindingId(findingId);
    setActiveTab('findings');
  };

  const handleOverrideFinding = (findingId: string, verifiedNote: string) => {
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
  };

  const handleRevertOverride = (findingId: string) => {
    if (!analysis) return;
    // Re-analyse fresh from immutable rawText to guarantee exact deterministic restoration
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
        status: !looksUnresolved ? ('Confirmed' as const) : sec.status === 'Confirmed' ? ('Unclear' as const) : sec.status,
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {showSplash && <LoadingScreen onComplete={() => setShowSplash(false)} />}

      <Header
        analysis={analysis}
        onOpenAudit={() => setIsAuditOpen(true)}
        onPrint={() => window.print()}
        onClearAll={handleClearAll}
        onReplayIntro={() => setShowSplash(true)}
      />

      <main className="no-print mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* LEFT PANE: Immutable Source Verification Workspace */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <SourceWorkspacePane
              draftInput={draftInput}
              analysis={analysis}
              activeDemoId={activeDemoId}
              activeFindingId={activeFindingId}
              onDraftChange={handleDraftChange}
              onAnalyze={handleAnalyze}
              onSelectDemo={handleSelectDemo}
              onSelectFindingFromSource={handleSelectFindingFromSource}
            />
          </div>

          {/* RIGHT PANE: Structured Scoping Analysis, Brief & Client Questions */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            {hasAnalyzedContent && analysis ? (
              <>
                <ClarityScoreCard breakdown={analysis.scoreBreakdown} />

                {/* Workspace Navigation Tabs */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
                  <div
                    role="tablist"
                    aria-label="Scoping workspace sections"
                    className="flex flex-wrap border-b border-slate-200 bg-slate-50/70 px-2 pt-2"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'findings'}
                      onClick={() => setActiveTab('findings')}
                      className={`inline-flex items-center gap-1.5 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeTab === 'findings'
                          ? 'border-indigo-600 bg-white text-indigo-700'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ListChecks className="h-4 w-4" aria-hidden="true" />
                      <span>Findings &amp; Citations</span>
                      <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                        {analysis.findings.length}
                      </span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'brief'}
                      onClick={() => setActiveTab('brief')}
                      className={`inline-flex items-center gap-1.5 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeTab === 'brief'
                          ? 'border-indigo-600 bg-white text-indigo-700'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      <span>Editable Brief &amp; Checklist</span>
                    </button>

                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'questions'}
                      onClick={() => setActiveTab('questions')}
                      className={`inline-flex items-center gap-1.5 rounded-t-xl border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                        activeTab === 'questions'
                          ? 'border-indigo-600 bg-white text-indigo-700'
                          : 'border-transparent text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                      <span>Client Questions</span>
                      <span className="rounded-full bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] text-indigo-700">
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
                        onNotify={notify}
                      />
                    )}
                  </div>
                </div>
              </>
            ) : (
              /* Graceful Empty State */
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <ScanSearch className="h-6 w-6" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  Paste a client request to inspect scope without guesswork
                </h2>
                <p className="mt-1.5 max-w-md text-sm text-slate-500">
                  BriefReady extracts only verifiable facts with verbatim character quotes, flags
                  subjective trap words, and leaves unresolved dimensions clearly marked{' '}
                  <strong className="text-rose-700">To be confirmed</strong>.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectDemo('vague-website')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>Try Benchmark: "Build a modern website quickly."</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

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
