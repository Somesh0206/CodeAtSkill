import { describe, expect, it } from 'vitest';
import {
  analyzeClientRequest,
  enforceNoQuoteNoConfirmation,
} from './extractor';
import {
  postValidateExternalFindings,
  redactContactIdentifiers,
  runHallucinationGuardrailDemo,
} from './optionalAi';
import { processAssistantQuery } from './assistantBrain';
import {
  compareClientRevision,
  generateSuggestedExclusions,
  SAMPLE_FOLLOWUP_REPLY,
} from './revisionDiff';
import { DEMO_SCENARIOS } from '../data/demoRequests';
import { buildHighlightSegments } from '../utils/highlightSegments';
import type { Finding } from '../types/brief';

describe('BriefReady Deterministic Extraction Engine', () => {
  it('matches the exact worked benchmark: "Build a modern website quickly."', () => {
    const raw = 'Build a modern website quickly.';
    const res = analyzeClientRequest(raw);

    expect(res.clarityScore).toBe(18);
    expect(res.scoreBreakdown.confirmedDimensions).toBe(1);
    expect(res.scoreBreakdown.unclearDimensions).toBe(2);
    expect(res.scoreBreakdown.missingDimensions).toBe(5);

    const deliverable = res.findings.find(
      (f) => f.dimensionId === 'primary_deliverable' && f.status === 'Confirmed'
    );
    expect(deliverable).toBeDefined();
    expect(deliverable?.exactQuote).toBe('Build a modern website');
    expect(deliverable?.startIndex).toBe(0);
    expect(deliverable?.endIndex).toBe(22);

    const aesthetic = res.findings.find(
      (f) => f.dimensionId === 'aesthetic_direction' && f.status === 'Unclear'
    );
    expect(aesthetic?.exactQuote).toBe('modern');
    expect(aesthetic?.startIndex).toBe(8);
    expect(aesthetic?.endIndex).toBe(14);

    const timeline = res.findings.find(
      (f) => f.dimensionId === 'timeline_deadline' && f.status === 'Unclear'
    );
    expect(timeline?.exactQuote).toBe('quickly');
    expect(timeline?.startIndex).toBe(23);
    expect(timeline?.endIndex).toBe(30);

    expect(res.missingDecisions).toEqual([
      'Pages & Structure',
      'Core Features',
      'Content Ownership',
      'Definition of Done',
      'Budget / Constraints',
    ]);

    // Zero-Guess Brief Lock: all unresolved sections explicitly say "To be confirmed"
    const unresolvedBriefSections = res.briefSections.filter((s) => !s.isResolved);
    expect(unresolvedBriefSections.length).toBe(7);
    for (const sec of unresolvedBriefSections) {
      expect(sec.content).toMatch(/To be confirmed/i);
    }

    // Prioritised questions quote the client's exact words for vague terms
    expect(res.clientQuestions.some((q) => q.text.includes('"quickly"'))).toBe(true);
    expect(res.clientQuestions.some((q) => q.text.includes('"modern"'))).toBe(true);
  });

  it('enforces the No-Quote-No-Confirmation invariant and downgrades fabricated quotes to Missing', () => {
    const raw = 'Build a modern website quickly.';
    const fabricated: Finding[] = [
      {
        id: 'fake-1',
        dimensionId: 'pages_structure',
        category: 'Pages & Structure',
        status: 'Confirmed',
        summary: 'Home, About, Services, and Contact pages',
        exactQuote: 'Home, About, Services, and Contact pages',
        startIndex: 0,
        endIndex: 40,
        rationale: 'Simulated hallucination',
      },
      {
        id: 'fake-2',
        dimensionId: 'timeline_deadline',
        category: 'Timeline / Deadline',
        status: 'Confirmed',
        summary: 'Delivery within 2 weeks',
        exactQuote: 'within 2 weeks',
        startIndex: null,
        endIndex: null,
        rationale: 'Simulated hallucination',
      },
    ];

    const { verifiedFindings, guardrailEvents } = enforceNoQuoteNoConfirmation(raw, fabricated);
    expect(verifiedFindings.every((f) => f.status === 'Missing')).toBe(true);
    expect(verifiedFindings.every((f) => f.exactQuote === null)).toBe(true);
    expect(guardrailEvents.every((e) => e.action === 'DOWNGRADED_TO_MISSING')).toBe(true);

    const demoRun = runHallucinationGuardrailDemo(raw);
    expect(demoRun.verifiedFindings[0].status).toBe('Missing');
    expect(demoRun.verifiedFindings[1].status).toBe('Missing');
    expect(demoRun.verifiedFindings[2].status).toBe('Confirmed');
  });

  it('handles empty input, super short input, conflicting dates, and HTML/XSS snippets safely', () => {
    // 1. Empty / whitespace
    const emptyRes = analyzeClientRequest('   \n  ');
    expect(emptyRes.clarityScore).toBe(0);
    expect(emptyRes.missingDecisions.length).toBe(8);

    // 2. Super short input
    const shortRes = analyzeClientRequest('Need an app.');
    expect(shortRes.findings.length).toBeGreaterThanOrEqual(8);

    // 3. Conflicting dates
    const conflictRes = analyzeClientRequest(
      'Build a website with a contact form by Friday, or actually launch on May 20, 2026.'
    );
    expect(conflictRes.scoreBreakdown.hasConflict).toBe(true);
    const conflictFinding = conflictRes.findings.find(
      (f) => f.dimensionId === 'timeline_deadline' && f.status === 'Unclear'
    );
    expect(conflictFinding?.summary).toMatch(/Conflicting/i);

    // 4. Adversarial HTML/XSS snippet
    const xssInput = '<script>alert("xss")</script> Build a modern website quickly.';
    const xssRes = analyzeClientRequest(xssInput);
    expect(xssRes.rawText).toBe(xssInput);
    for (const f of xssRes.findings) {
      if (f.exactQuote !== null && f.startIndex !== null && f.endIndex !== null) {
        expect(xssInput.slice(f.startIndex, f.endIndex)).toBe(f.exactQuote);
      }
    }
  });

  it('scores the 3 built-in demo scenarios with clear ascending clarity', () => {
    const vague = analyzeClientRequest(DEMO_SCENARIOS[0].rawText);
    const partial = analyzeClientRequest(DEMO_SCENARIOS[1].rawText);
    const detailed = analyzeClientRequest(DEMO_SCENARIOS[2].rawText);

    expect(vague.clarityScore).toBeLessThan(partial.clarityScore);
    expect(partial.clarityScore).toBeLessThan(detailed.clarityScore);
    expect(detailed.clarityScore).toBeGreaterThanOrEqual(85);
    expect(detailed.scoreBreakdown.hasConflict).toBe(false);
  });

  it('reconstructs rawText byte-for-byte with sweep-line highlight segments on nested quotes', () => {
    const raw = 'Build a modern website quickly.';
    const res = analyzeClientRequest(raw);
    const segments = buildHighlightSegments(raw, res.findings);

    expect(segments.map((s) => s.text).join('')).toBe(raw);
    const modernSeg = segments.find((s) => s.text === 'modern');
    expect(modernSeg).toBeDefined();
    expect(modernSeg?.primaryStatus).toBe('Unclear');
    // Both f-01 ("Build a modern website") and f-02 ("modern") cover this slice
    expect(modernSeg?.findings.length).toBeGreaterThanOrEqual(2);
  });

  it('redacts contact identifiers and post-validates external AI findings', () => {
    const sample = 'Email me at founder@example.com or call +1 555-234-5678 about the website.';
    const { redactedText, redactionCount } = redactContactIdentifiers(sample);
    expect(redactionCount).toBe(2);
    expect(redactedText).toContain('[REDACTED_EMAIL]');
    expect(redactedText).toContain('[REDACTED_PHONE]');
    expect(redactedText).not.toContain('founder@example.com');

    const { verifiedFindings } = postValidateExternalFindings(sample, [
      {
        dimensionId: 'primary_deliverable',
        status: 'Confirmed',
        summary: 'Website requested',
        exactQuote: 'website',
      },
      {
        dimensionId: 'budget_constraints',
        status: 'Confirmed',
        summary: 'Invented $5000 budget',
        exactQuote: '$5000',
      },
    ]);
    expect(verifiedFindings[0].status).toBe('Confirmed');
    expect(verifiedFindings[1].status).toBe('Missing');
  });

  it('handles Siri/Google Assistant voice commands accurately without fabricating scope', () => {
    const analysis = analyzeClientRequest('Build a modern website quickly.');

    const darkRes = processAssistantQuery('Switch to dark mode', analysis, 'light');
    expect(darkRes.action).toEqual({ type: 'SET_THEME', theme: 'dark' });

    const missingRes = processAssistantQuery("What's missing?", analysis, 'dark');
    expect(missingRes.text).toContain('Pages & Structure');
    expect(missingRes.text).toContain('5 mandatory dimension');

    const scoreRes = processAssistantQuery('Explain the clarity score', analysis, 'dark');
    expect(scoreRes.text).toContain('18/100');

    const confirmRes = processAssistantQuery(
      'Confirm budget is $2,500',
      analysis,
      'dark'
    );
    expect(confirmRes.action).toEqual({
      type: 'OVERRIDE_DIMENSION',
      dimensionId: 'budget_constraints',
      note: 'budget is $2,500',
    });

    const dictateRes = processAssistantQuery(
      'Analyze: Build a portfolio website with 3 pages by Friday',
      analysis,
      'dark'
    );
    expect(dictateRes.action).toEqual({
      type: 'ANALYZE_TEXT',
      text: 'Build a portfolio website with 3 pages by Friday',
    });
  });

  it('computes Revision Diff upgrades and Out-of-Scope Exclusions accurately', () => {
    const initial = 'Build a modern website quickly.';
    const diff = compareClientRevision(initial, SAMPLE_FOLLOWUP_REPLY);

    expect(diff.scoreBefore).toBe(18);
    expect(diff.scoreAfter).toBeGreaterThan(70);
    expect(diff.scoreDelta).toBeGreaterThan(50);
    expect(diff.upgradedCount).toBeGreaterThanOrEqual(5);

    const initialAnalysis = analyzeClientRequest(initial);
    const exclusions = generateSuggestedExclusions(initialAnalysis);
    expect(exclusions.length).toBe(7); // 7 unresolved dimensions get protective exclusion clauses
  });
});
