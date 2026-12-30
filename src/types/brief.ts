export type FindingStatus = 'Confirmed' | 'Unclear' | 'Missing';

export type ScopingDimensionId =
  | 'primary_deliverable'
  | 'aesthetic_direction'
  | 'timeline_deadline'
  | 'pages_structure'
  | 'core_features'
  | 'content_ownership'
  | 'definition_of_done'
  | 'budget_constraints';

export type VagueClass = 'Design' | 'Complexity' | 'Speed' | 'Budget' | 'DoneState';

export type QuestionPriority = 'High' | 'Medium' | 'Low';

export type CopyTone = 'chat' | 'email';

export interface ScopingDimensionMeta {
  id: ScopingDimensionId;
  label: string;
  shortLabel: string;
  defaultMissingSummary: string;
  defaultMissingQuestion: string;
  defaultPriority: QuestionPriority;
  briefPrompt: string;
}

export interface VagueTermMatch {
  term: string;
  vagueClass: VagueClass;
  reason: string;
  startIndex: number;
  endIndex: number;
}

export interface Finding {
  id: string;
  dimensionId: ScopingDimensionId;
  category: string;
  status: FindingStatus;
  summary: string;
  exactQuote: string | null;
  startIndex: number | null;
  endIndex: number | null;
  rationale: string;
  vagueTerm?: {
    term: string;
    vagueClass: VagueClass;
    reason: string;
  };
  isUserOverridden?: boolean;
  userNote?: string;
}

export interface ClientQuestion {
  id: string;
  dimensionId: ScopingDimensionId;
  priority: QuestionPriority;
  text: string;
  sourceQuote: string | null;
  included: boolean;
}

export interface BriefSection {
  dimensionId: ScopingDimensionId;
  title: string;
  status: FindingStatus;
  content: string;
  isResolved: boolean;
  isUserEdited: boolean;
  sourceQuotes: string[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  status: 'Confirmed' | 'To be confirmed';
  checked: boolean;
  dimensionId: ScopingDimensionId;
  sourceQuote: string | null;
}

export interface ClarityScoreBreakdown {
  score: number;
  confirmedDimensions: number;
  unclearDimensions: number;
  missingDimensions: number;
  totalDimensions: number;
  vagueTermsCount: number;
  hasConflict: boolean;
  riskLevel: 'High Assumption Risk' | 'Moderate Assumption Risk' | 'Low Risk — Ready to Quote';
  formulaText: string;
}

export interface GuardrailEvent {
  id: string;
  timestamp: string;
  action: 'VERIFIED' | 'DOWNGRADED_TO_MISSING';
  category: string;
  claimedQuote: string | null;
  reason: string;
}

export interface ScopingAnalysis {
  requestId: string;
  analyzedAt: string;
  rawText: string;
  clarityScore: number;
  scoreBreakdown: ClarityScoreBreakdown;
  findings: Finding[];
  vagueTerms: VagueTermMatch[];
  missingDecisions: string[];
  clientQuestions: ClientQuestion[];
  briefSections: BriefSection[];
  checklist: ChecklistItem[];
  guardrailEvents: GuardrailEvent[];
  engineMode: 'deterministic-offline' | 'ai-assisted-verified';
}

export interface DemoScenario {
  id: string;
  title: string;
  badge: string;
  channel: string;
  description: string;
  rawText: string;
}
