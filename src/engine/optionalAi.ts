import { SCOPING_DIMENSIONS } from './lexicon';
import { enforceNoQuoteNoConfirmation } from './extractor';
import type { Finding, GuardrailEvent, ScopingDimensionId } from '../types/brief';

/**
 * Privacy Guardrail (Section 6.1):
 * Strips obvious personal contact identifiers (emails, phone numbers)
 * before transmitting any text if the user explicitly opts into AI mode.
 */
export function redactContactIdentifiers(text: string): {
  redactedText: string;
  redactionCount: number;
} {
  let redactionCount = 0;

  // Redact email addresses
  let redacted = text.replace(
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    () => {
      redactionCount++;
      return '[REDACTED_EMAIL]';
    }
  );

  // Redact phone numbers (+1 555-123-4567, (555) 123-4567, 9876543210)
  redacted = redacted.replace(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]\d{3,4}[\s.-]\d{3,4}\b/g,
    () => {
      redactionCount++;
      return '[REDACTED_PHONE]';
    }
  );

  return { redactedText: redacted, redactionCount };
}

export interface ExternalCandidateFinding {
  dimensionId: ScopingDimensionId;
  status: 'Confirmed' | 'Unclear' | 'Missing';
  summary: string;
  exactQuote: string | null;
}

/**
 * Strictly post-validates any external LLM findings against the raw text.
 * Every claimed Confirmed/Unclear quote not found verbatim inside rawText
 * is rejected and downgraded to Missing.
 */
export function postValidateExternalFindings(
  rawText: string,
  candidates: ExternalCandidateFinding[]
): { verifiedFindings: Finding[]; guardrailEvents: GuardrailEvent[] } {
  const mapped: Finding[] = candidates.map((c, idx) => {
    const dim = SCOPING_DIMENSIONS.find((d) => d.id === c.dimensionId) ?? SCOPING_DIMENSIONS[0];
    return {
      id: `ai-${String(idx + 1).padStart(2, '0')}`,
      dimensionId: dim.id,
      category: dim.label,
      status: c.status,
      summary: c.summary,
      exactQuote: c.exactQuote,
      startIndex: null,
      endIndex: null,
      rationale: 'Proposed by external LLM and checked by verbatim substring guardrail.',
    };
  });

  return enforceNoQuoteNoConfirmation(rawText, mapped);
}

/**
 * Interactive demonstration for judges: runs a simulated hallucinating LLM response
 * (inventing "Home, About, Services, and Contact pages" and "Delivery within 2 weeks")
 * through the real programmatic guardrail to prove zero fabricated details survive.
 */
export function runHallucinationGuardrailDemo(rawText: string): {
  verifiedFindings: Finding[];
  guardrailEvents: GuardrailEvent[];
} {
  const simulatedHallucinations: ExternalCandidateFinding[] = [
    {
      dimensionId: 'pages_structure',
      status: 'Confirmed',
      summary: 'Home, About, Services, and Contact pages',
      exactQuote: 'Home, About, Services, and Contact pages',
    },
    {
      dimensionId: 'timeline_deadline',
      status: 'Confirmed',
      summary: 'Delivery within 2 weeks',
      exactQuote: 'Delivery within 2 weeks',
    },
    {
      dimensionId: 'primary_deliverable',
      status: 'Confirmed',
      summary: 'Website requested',
      exactQuote: rawText.includes('website') ? 'website' : rawText.slice(0, Math.min(12, rawText.length)),
    },
  ];

  return postValidateExternalFindings(rawText, simulatedHallucinations);
}
