import { analyzeClientRequest } from './extractor';
import { SCOPING_DIMENSIONS } from './lexicon';
import type { ScopingAnalysis, ScopingDimensionId } from '../types/brief';

export interface DimensionDiffRow {
  dimensionId: ScopingDimensionId;
  label: string;
  beforeStatus: 'Confirmed' | 'Unclear' | 'Missing';
  afterStatus: 'Confirmed' | 'Unclear' | 'Missing';
  change: 'upgraded' | 'still_open' | 'unchanged_confirmed' | 'regressed';
  newlyConfirmedQuotes: string[];
}

export interface RevisionDiffResult {
  initialAnalysis: ScopingAnalysis;
  combinedAnalysis: ScopingAnalysis;
  followUpText: string;
  scoreBefore: number;
  scoreAfter: number;
  scoreDelta: number;
  upgradedCount: number;
  remainingOpenCount: number;
  rows: DimensionDiffRow[];
}

function getDimensionStatus(
  analysis: ScopingAnalysis,
  dimId: ScopingDimensionId
): 'Confirmed' | 'Unclear' | 'Missing' {
  const items = analysis.findings.filter((f) => f.dimensionId === dimId);
  if (
    items.some(
      (f) => f.status === 'Unclear' && f.summary.toLowerCase().includes('conflicting')
    )
  ) {
    return 'Unclear';
  }
  if (items.some((f) => f.status === 'Confirmed')) return 'Confirmed';
  if (items.some((f) => f.status === 'Unclear')) return 'Unclear';
  return 'Missing';
}

const STATUS_RANK: Record<'Missing' | 'Unclear' | 'Confirmed', number> = {
  Missing: 0,
  Unclear: 1,
  Confirmed: 2,
};

/**
 * Side-by-Side Revision Diff Engine (Blueprint Section 7.4):
 * Combines the initial client request with their follow-up reply and computes
 * exact dimension upgrades (Missing/Unclear -> Confirmed) and Clarity Score delta.
 */
export function compareClientRevision(
  initialRequest: string,
  followUpReply: string
): RevisionDiffResult {
  const initialAnalysis = analyzeClientRequest(initialRequest);
  const combinedRaw = followUpReply.trim()
    ? `${initialRequest.trim()}\n\n--- Client Follow-Up Reply ---\n${followUpReply.trim()}`
    : initialRequest;
  const combinedAnalysis = analyzeClientRequest(combinedRaw);

  const rows: DimensionDiffRow[] = SCOPING_DIMENSIONS.map((dim) => {
    const beforeStatus = getDimensionStatus(initialAnalysis, dim.id);
    const afterStatus = getDimensionStatus(combinedAnalysis, dim.id);

    const beforeQuotes = new Set(
      initialAnalysis.findings
        .filter((f) => f.dimensionId === dim.id && f.status === 'Confirmed' && f.exactQuote)
        .map((f) => f.exactQuote!)
    );

    const newlyConfirmedQuotes = combinedAnalysis.findings
      .filter(
        (f) =>
          f.dimensionId === dim.id &&
          f.status === 'Confirmed' &&
          f.exactQuote &&
          !beforeQuotes.has(f.exactQuote)
      )
      .map((f) => f.exactQuote!);

    let change: DimensionDiffRow['change'];
    if (STATUS_RANK[afterStatus] > STATUS_RANK[beforeStatus]) {
      change = 'upgraded';
    } else if (STATUS_RANK[afterStatus] < STATUS_RANK[beforeStatus]) {
      change = 'regressed';
    } else if (afterStatus === 'Confirmed') {
      change = 'unchanged_confirmed';
    } else {
      change = 'still_open';
    }

    return {
      dimensionId: dim.id,
      label: dim.label,
      beforeStatus,
      afterStatus,
      change,
      newlyConfirmedQuotes,
    };
  });

  const upgradedCount = rows.filter((r) => r.change === 'upgraded').length;
  const remainingOpenCount = rows.filter((r) => r.afterStatus !== 'Confirmed').length;

  return {
    initialAnalysis,
    combinedAnalysis,
    followUpText: followUpReply,
    scoreBefore: initialAnalysis.clarityScore,
    scoreAfter: combinedAnalysis.clarityScore,
    scoreDelta: combinedAnalysis.clarityScore - initialAnalysis.clarityScore,
    upgradedCount,
    remainingOpenCount,
    rows,
  };
}

export interface ScopeExclusionItem {
  id: string;
  dimensionId: ScopingDimensionId;
  text: string;
  included: boolean;
}

const EXCLUSION_TEMPLATES: Record<ScopingDimensionId, string> = {
  primary_deliverable:
    'Additional deliverables outside the confirmed core artifact require a separate scope agreement.',
  pages_structure:
    'Extra pages, screens, or custom sub-layouts beyond the confirmed sitemap are excluded.',
  core_features:
    'Unconfirmed interactive features (e.g., user auth, payments, CMS, admin panels) are out of scope until specified.',
  timeline_deadline:
    'Rush turnaround or fixed launch guarantees are excluded until an explicit milestone calendar is approved.',
  aesthetic_direction:
    'Unlimited visual redesign cycles are excluded; design direction is locked after reference approval.',
  content_ownership:
    'Copywriting, brand logo design, and stock/custom photography are excluded unless explicitly scoped.',
  definition_of_done:
    'Live server hosting, domain DNS configuration, ongoing maintenance, and advanced SEO are excluded unless confirmed.',
  budget_constraints:
    'Third-party paid SaaS subscriptions, paid APIs, and commercial fonts/licenses are billed directly to the client.',
};

/**
 * Generates polite, protective Out-of-Scope Exclusion clauses (Blueprint Table 2.1)
 * for every unresolved scoping dimension so freelancers prevent unpaid scope creep.
 */
export function generateSuggestedExclusions(
  analysis: ScopingAnalysis
): ScopeExclusionItem[] {
  const items: ScopeExclusionItem[] = [];
  for (const dim of SCOPING_DIMENSIONS) {
    const status = getDimensionStatus(analysis, dim.id);
    if (status !== 'Confirmed') {
      items.push({
        id: `excl-${dim.id}`,
        dimensionId: dim.id,
        text: EXCLUSION_TEMPLATES[dim.id],
        included: true,
      });
    }
  }
  return items;
}

export const SAMPLE_FOLLOWUP_REPLY =
  'Good questions! We need 4 pages (Home, About, Services, and Contact page) with a contact form with email capture. Our team will supply all copy, logos, and images by Wednesday. Please deploy to our Netlify account with responsive mobile QA and basic SEO setup. Target deadline is June 12, 2026 and our approved budget is $1,800.';
