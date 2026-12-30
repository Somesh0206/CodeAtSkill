import type { ScopingAnalysis } from '../types/brief';

interface PrintableSummaryProps {
  analysis: ScopingAnalysis | null;
}

export function PrintableSummary({ analysis }: PrintableSummaryProps) {
  if (!analysis || !analysis.rawText.trim()) return null;

  return (
    <div className="print-only hidden p-6 text-slate-900">
      <div className="border-b-2 border-slate-900 pb-3">
        <h1 className="text-2xl font-bold">BriefReady — Evidence-Backed Project Brief</h1>
        <p className="mt-1 text-xs text-slate-600">
          Request ID: {analysis.requestId} | Scope Clarity Score: {analysis.clarityScore}/100 (
          {analysis.scoreBreakdown.riskLevel})
        </p>
        <p className="font-mono text-[11px] text-slate-500">
          {analysis.scoreBreakdown.formulaText}
        </p>
      </div>

      <div className="mt-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Original Client Request (Verbatim)
        </h2>
        <blockquote className="mt-1.5 border-l-4 border-slate-400 bg-slate-50 p-3 text-sm whitespace-pre-wrap">
          {analysis.rawText}
        </blockquote>
      </div>

      <div className="mt-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          8-Dimension Scoping Brief
        </h2>
        <div className="mt-2 space-y-2.5">
          {analysis.briefSections.map((sec) => (
            <div key={sec.dimensionId} className="rounded border border-slate-300 p-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{sec.title}</span>
                <span>{sec.isResolved ? '[Confirmed]' : '[To be confirmed]'}</span>
              </div>
              <p className="mt-1 text-xs whitespace-pre-wrap text-slate-800">{sec.content}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Deliverables Checklist
        </h2>
        <ul className="mt-2 space-y-1 text-xs">
          {analysis.checklist.map((item) => (
            <li key={item.id}>
              [{item.checked ? 'x' : ' '}] <strong>[{item.status}]</strong> {item.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
          Prioritised Clarification Questions
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs">
          {analysis.clientQuestions
            .filter((q) => q.included)
            .map((q) => (
              <li key={q.id}>
                <strong>[{q.priority}]</strong> {q.text}
              </li>
            ))}
        </ol>
      </div>
    </div>
  );
}
