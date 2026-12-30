import {
  AESTHETIC_CONCRETE_PATTERNS,
  BUDGET_CONSTRAINT_PATTERNS,
  CONTENT_OWNERSHIP_PATTERNS,
  DEFINITION_OF_DONE_PATTERNS,
  DELIVERABLE_PATTERNS,
  EXPLICIT_DATE_PATTERNS,
  FEATURE_PATTERNS,
  PAGES_STRUCTURE_PATTERNS,
  SCOPING_DIMENSIONS,
  VAGUE_LEXICON,
} from './lexicon';
import type {
  BriefSection,
  ChecklistItem,
  ClarityScoreBreakdown,
  ClientQuestion,
  Finding,
  GuardrailEvent,
  QuestionPriority,
  ScopingAnalysis,
  ScopingDimensionId,
  VagueTermMatch,
} from '../types/brief';

interface RawMatch {
  exactQuote: string;
  startIndex: number;
  endIndex: number;
}

function collectPatternMatches(rawText: string, patterns: RegExp[]): RawMatch[] {
  const matches: RawMatch[] = [];
  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(rawText)) !== null) {
      const exactQuote = m[0];
      if (!exactQuote.trim()) {
        if (regex.lastIndex === m.index) regex.lastIndex++;
        continue;
      }
      // Trim leading/trailing whitespace while keeping exact offsets
      const leadingSpaces = exactQuote.length - exactQuote.trimStart().length;
      const trimmed = exactQuote.trim();
      const startIndex = m.index + leadingSpaces;
      const endIndex = startIndex + trimmed.length;
      matches.push({ exactQuote: trimmed, startIndex, endIndex });
      if (regex.lastIndex === m.index) regex.lastIndex++;
    }
  }
  return deduplicateOverlappingMatches(matches);
}

/**
 * Keeps longest non-overlapping matches when multiple patterns match the same span.
 */
function deduplicateOverlappingMatches(matches: RawMatch[]): RawMatch[] {
  const sorted = [...matches].sort((a, b) => {
    const lenDiff = (b.endIndex - b.startIndex) - (a.endIndex - a.startIndex);
    if (lenDiff !== 0) return lenDiff;
    return a.startIndex - b.startIndex;
  });

  const kept: RawMatch[] = [];
  for (const candidate of sorted) {
    const overlapsExisting = kept.some(
      (k) => candidate.startIndex < k.endIndex && candidate.endIndex > k.startIndex
    );
    if (!overlapsExisting) {
      kept.push(candidate);
    }
  }

  return kept.sort((a, b) => a.startIndex - b.startIndex);
}

function getSurroundingSentence(rawText: string, startIndex: number, endIndex: number): string {
  const before = rawText.slice(0, startIndex);
  const after = rawText.slice(endIndex);
  const sentenceStart = Math.max(before.lastIndexOf('.'), before.lastIndexOf('\n'), before.lastIndexOf('!'), before.lastIndexOf('?')) + 1;
  const nextPunct = after.search(/[.!?\n]/);
  const sentenceEnd = nextPunct === -1 ? rawText.length : endIndex + nextPunct;
  return rawText.slice(sentenceStart, sentenceEnd).trim();
}

/**
 * Programmatic Anti-Hallucination Guardrail (Section 6.3):
 * "No Quote, No Confirmation" — every Confirmed or Unclear finding MUST match
 * the exact verbatim substring at [startIndex, endIndex] inside rawText.
 * Any finding that fails verification is automatically downgraded to Missing.
 */
export function enforceNoQuoteNoConfirmation(
  rawText: string,
  findings: Finding[]
): { verifiedFindings: Finding[]; guardrailEvents: GuardrailEvent[] } {
  const guardrailEvents: GuardrailEvent[] = [];
  const now = new Date().toISOString();

  const verifiedFindings = findings.map((finding): Finding => {
    if (finding.status === 'Missing' || finding.isUserOverridden) {
      return finding;
    }

    const quote = finding.exactQuote;
    const start = finding.startIndex;
    const end = finding.endIndex;

    const hasValidOffsets =
      typeof quote === 'string' &&
      quote.length > 0 &&
      typeof start === 'number' &&
      typeof end === 'number' &&
      start >= 0 &&
      end <= rawText.length &&
      start < end &&
      rawText.slice(start, end) === quote;

    if (hasValidOffsets) {
      guardrailEvents.push({
        id: `gr-${finding.id}`,
        timestamp: now,
        action: 'VERIFIED',
        category: finding.category,
        claimedQuote: quote,
        reason: `Exact verbatim substring verified at characters [${start}:${end}].`,
      });
      return finding;
    }

    // Attempt exact verbatim recovery if start/end were omitted (e.g. from external AI JSON)
    if (typeof quote === 'string' && quote.length > 0) {
      const exactIdx = rawText.indexOf(quote);
      if (exactIdx !== -1) {
        guardrailEvents.push({
          id: `gr-${finding.id}`,
          timestamp: now,
          action: 'VERIFIED',
          category: finding.category,
          claimedQuote: quote,
          reason: `Verbatim quote anchored to characters [${exactIdx}:${exactIdx + quote.length}].`,
        });
        return {
          ...finding,
          startIndex: exactIdx,
          endIndex: exactIdx + quote.length,
        };
      }
    }

    // Failed strict verbatim verification -> downgrade to Missing!
    const dimMeta = SCOPING_DIMENSIONS.find((d) => d.id === finding.dimensionId);
    guardrailEvents.push({
      id: `gr-${finding.id}`,
      timestamp: now,
      action: 'DOWNGRADED_TO_MISSING',
      category: finding.category,
      claimedQuote: quote,
      reason: 'Anti-hallucination invariant triggered: claimed quote does not exist verbatim in source text. Downgraded to Missing.',
    });

    return {
      ...finding,
      status: 'Missing',
      exactQuote: null,
      startIndex: null,
      endIndex: null,
      vagueTerm: undefined,
      summary: dimMeta?.defaultMissingSummary ?? 'To be confirmed — no verbatim source evidence found.',
      rationale: 'Downgraded by No-Quote-No-Confirmation guardrail because no exact quote was found in the raw request.',
    };
  });

  return { verifiedFindings, guardrailEvents };
}

export function calculateClarityScore(
  findings: Finding[],
  hasConflict = false
): ClarityScoreBreakdown {
  const totalDimensions = SCOPING_DIMENSIONS.length;
  let confirmedDimensions = 0;
  let unclearDimensions = 0;
  let missingDimensions = 0;
  let extraVagueOnConfirmed = 0;

  for (const dim of SCOPING_DIMENSIONS) {
    const dimFindings = findings.filter((f) => f.dimensionId === dim.id);
    const hasConfirmed = dimFindings.some((f) => f.status === 'Confirmed');
    const unclearItems = dimFindings.filter((f) => f.status === 'Unclear');
    const hasDimConflict = unclearItems.some((f) => f.summary.toLowerCase().includes('conflicting'));

    if (hasDimConflict) {
      unclearDimensions++;
    } else if (hasConfirmed) {
      confirmedDimensions++;
      extraVagueOnConfirmed += unclearItems.length;
    } else if (unclearItems.length > 0) {
      unclearDimensions++;
    } else {
      missingDimensions++;
    }
  }

  const confirmedPoints = confirmedDimensions * 12.5;
  const unclearPoints = unclearDimensions * 2.75;
  const vagueDeduction = Math.min(12, extraVagueOnConfirmed * 2);
  const conflictPenalty = hasConflict ? 8 : 0;

  const rawScore = confirmedPoints + unclearPoints - vagueDeduction - conflictPenalty;
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const vagueTermsCount = findings.filter((f) => Boolean(f.vagueTerm) && f.status === 'Unclear').length;

  let riskLevel: ClarityScoreBreakdown['riskLevel'];
  if (score >= 75 && !hasConflict) {
    riskLevel = 'Low Risk — Ready to Quote';
  } else if (score >= 40) {
    riskLevel = 'Moderate Assumption Risk';
  } else {
    riskLevel = 'High Assumption Risk';
  }

  const parts = [
    `Confirmed ${confirmedDimensions}/${totalDimensions} (+${confirmedPoints.toFixed(1)})`,
    `Unclear ${unclearDimensions} (+${unclearPoints.toFixed(2)})`,
  ];
  if (vagueDeduction > 0) parts.push(`Ambiguous modifiers (−${vagueDeduction})`);
  if (conflictPenalty > 0) parts.push(`Date conflict (−${conflictPenalty})`);

  return {
    score,
    confirmedDimensions,
    unclearDimensions,
    missingDimensions,
    totalDimensions,
    vagueTermsCount,
    hasConflict,
    riskLevel,
    formulaText: `${parts.join(' ')} = ${score}/100`,
  };
}

function buildBriefSections(findings: Finding[]): BriefSection[] {
  return SCOPING_DIMENSIONS.map((dim) => {
    const dimFindings = findings.filter((f) => f.dimensionId === dim.id);
    const confirmed = dimFindings.filter((f) => f.status === 'Confirmed');
    const unclear = dimFindings.filter((f) => f.status === 'Unclear');

    const sourceQuotes = dimFindings
      .map((f) => f.exactQuote)
      .filter((q): q is string => Boolean(q));

    if (confirmed.length > 0 && !unclear.some((u) => u.summary.toLowerCase().includes('conflicting'))) {
      const confirmedLines = confirmed.map((c) => {
        if (c.isUserOverridden && c.userNote) {
          return `${c.userNote} (User-confirmed offline)`;
        }
        return c.exactQuote ? `${c.summary} — Source: "${c.exactQuote}"` : c.summary;
      });
      const unclearNotes = unclear.map(
        (u) => `Clarification needed on "${u.exactQuote}": ${u.summary}`
      );
      return {
        dimensionId: dim.id,
        title: dim.label,
        status: 'Confirmed',
        content: [...confirmedLines, ...unclearNotes].join('\n'),
        isResolved: true,
        isUserEdited: confirmed.some((c) => Boolean(c.isUserOverridden)),
        sourceQuotes,
      };
    }

    if (unclear.length > 0) {
      const quoted = unclear
        .map((u) => (u.exactQuote ? `"${u.exactQuote}" (${u.summary})` : u.summary))
        .join('; ');
      return {
        dimensionId: dim.id,
        title: dim.label,
        status: 'Unclear',
        content: `To be confirmed — Client wrote ${quoted}.`,
        isResolved: false,
        isUserEdited: false,
        sourceQuotes,
      };
    }

    return {
      dimensionId: dim.id,
      title: dim.label,
      status: 'Missing',
      content: dim.defaultMissingSummary,
      isResolved: false,
      isUserEdited: false,
      sourceQuotes: [],
    };
  });
}

function buildChecklist(findings: Finding[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  let seq = 1;

  // Add confirmed deliverables, pages, features, and DoD items first
  const actionableDims: ScopingDimensionId[] = [
    'primary_deliverable',
    'pages_structure',
    'core_features',
    'definition_of_done',
    'content_ownership',
  ];

  for (const dimId of actionableDims) {
    const dimMeta = SCOPING_DIMENSIONS.find((d) => d.id === dimId)!;
    const confirmed = findings.filter((f) => f.dimensionId === dimId && f.status === 'Confirmed');
    const unclear = findings.filter((f) => f.dimensionId === dimId && f.status === 'Unclear');

    if (confirmed.length > 0) {
      for (const c of confirmed) {
        items.push({
          id: `chk-${seq++}`,
          text: c.exactQuote ? `${c.summary} ("${c.exactQuote}")` : c.summary,
          status: 'Confirmed',
          checked: false,
          dimensionId: dimId,
          sourceQuote: c.exactQuote,
        });
      }
    } else if (unclear.length > 0) {
      items.push({
        id: `chk-${seq++}`,
        text: `[To be confirmed] ${dimMeta.label}: clarify "${unclear[0].exactQuote}" before work begins`,
        status: 'To be confirmed',
        checked: false,
        dimensionId: dimId,
        sourceQuote: unclear[0].exactQuote,
      });
    } else {
      items.push({
        id: `chk-${seq++}`,
        text: `[To be confirmed] Confirm ${dimMeta.label.toLowerCase()} scope`,
        status: 'To be confirmed',
        checked: false,
        dimensionId: dimId,
        sourceQuote: null,
      });
    }
  }

  return items;
}

function buildClientQuestions(findings: Finding[]): ClientQuestion[] {
  const priorityRank: Record<QuestionPriority, number> = { High: 0, Medium: 1, Low: 2 };
  const questions: ClientQuestion[] = [];
  const coveredDims = new Set<ScopingDimensionId>();
  let seq = 1;

  // 1. Conflicting dates get top High priority
  const conflictFinding = findings.find(
    (f) => f.status === 'Unclear' && f.summary.toLowerCase().includes('conflicting')
  );
  if (conflictFinding) {
    coveredDims.add(conflictFinding.dimensionId);
    questions.push({
      id: `q-${seq++}`,
      dimensionId: conflictFinding.dimensionId,
      priority: 'High',
      text: `You mentioned multiple dates (${conflictFinding.exactQuote}) — which exact date should we treat as the firm launch deadline?`,
      sourceQuote: conflictFinding.exactQuote,
      included: true,
    });
  }

  // 2. Unclear vague-term findings (quoting client's exact words!)
  for (const f of findings) {
    if (f.status !== 'Unclear' || !f.exactQuote) continue;
    if (coveredDims.has(f.dimensionId)) continue;
    coveredDims.add(f.dimensionId);

    const lexEntry = f.vagueTerm
      ? VAGUE_LEXICON.find((v) => v.vagueClass === f.vagueTerm?.vagueClass)
      : undefined;
    const dimMeta = SCOPING_DIMENSIONS.find((d) => d.id === f.dimensionId)!;

    const text = lexEntry
      ? lexEntry.questionTemplate(f.exactQuote)
      : `You mentioned "${f.exactQuote}" — could you clarify your expectations for ${dimMeta.label.toLowerCase()}?`;

    questions.push({
      id: `q-${seq++}`,
      dimensionId: f.dimensionId,
      priority: dimMeta.defaultPriority,
      text,
      sourceQuote: f.exactQuote,
      included: true,
    });
  }

  // 3. Missing dimensions
  for (const dim of SCOPING_DIMENSIONS) {
    if (coveredDims.has(dim.id)) continue;
    const dimFindings = findings.filter((f) => f.dimensionId === dim.id);
    const isMissing = dimFindings.every((f) => f.status === 'Missing');
    if (isMissing) {
      coveredDims.add(dim.id);
      questions.push({
        id: `q-${seq++}`,
        dimensionId: dim.id,
        priority: dim.defaultPriority,
        text: dim.defaultMissingQuestion,
        sourceQuote: null,
        included: true,
      });
    }
  }

  // Sort by blocker severity (High -> Medium -> Low)
  questions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  // Default cap: Top 7 included so busy clients aren't overwhelmed (Section 2.3 & 3.3)
  return questions.map((q, index) => ({
    ...q,
    included: index < 7,
  }));
}

/**
 * Main 4-Pass Deterministic Scoping Engine (Section 5.4)
 */
export function analyzeClientRequest(rawTextInput: string): ScopingAnalysis {
  const rawText = rawTextInput;
  const trimmed = rawText.trim();
  const requestId = `req-${Date.now().toString(36).slice(-5)}`;
  const analyzedAt = new Date().toISOString();

  if (!trimmed) {
    const emptyFindings: Finding[] = SCOPING_DIMENSIONS.map((dim, i) => ({
      id: `f-${String(i + 1).padStart(2, '0')}`,
      dimensionId: dim.id,
      category: dim.label,
      status: 'Missing',
      summary: dim.defaultMissingSummary,
      exactQuote: null,
      startIndex: null,
      endIndex: null,
      rationale: 'No client request text provided yet.',
    }));
    const scoreBreakdown = calculateClarityScore(emptyFindings, false);
    return {
      requestId,
      analyzedAt,
      rawText,
      clarityScore: scoreBreakdown.score,
      scoreBreakdown,
      findings: emptyFindings,
      vagueTerms: [],
      missingDecisions: SCOPING_DIMENSIONS.map((d) => d.label),
      clientQuestions: buildClientQuestions(emptyFindings),
      briefSections: buildBriefSections(emptyFindings),
      checklist: buildChecklist(emptyFindings),
      guardrailEvents: [],
      engineMode: 'deterministic-offline',
    };
  }

  const rawFindings: Finding[] = [];
  let seq = 1;
  const nextId = () => `f-${String(seq++).padStart(2, '0')}`;

  // =========================================================================
  // PASS 1: Explicit Date, Deadline Conflict, Budget & Platform Detector
  // =========================================================================
  const dateMatches = collectPatternMatches(rawText, EXPLICIT_DATE_PATTERNS);
  const deliveryDates: RawMatch[] = [];

  for (const dm of dateMatches) {
    const sentence = getSurroundingSentence(rawText, dm.startIndex, dm.endIndex).toLowerCase();
    const isContentHandoffDate =
      /\b(provide|supply|send|share|deliver)\b/.test(sentence) &&
      /\b(figma|copy|logos?|assets?|brand|photos?|images?|content)\b/.test(sentence) &&
      !/\b(launch|deadline|live|go live|release)\b/.test(sentence);

    if (!isContentHandoffDate) {
      deliveryDates.push(dm);
    }
  }

  // Detect conflicting dates (2+ distinct concrete delivery dates/durations excluding quarter context like "Q2 product launch" paired with a May date)
  const concreteDates = deliveryDates.filter((d) => !/^q[1-4]/i.test(d.exactQuote));
  const hasDateConflict = concreteDates.length >= 2;

  if (hasDateConflict) {
    const first = concreteDates[0];
    const second = concreteDates[1];
    rawFindings.push({
      id: nextId(),
      dimensionId: 'timeline_deadline',
      category: 'Timeline / Deadline',
      status: 'Unclear',
      summary: `Conflicting timeline references detected ("${first.exactQuote}" vs "${second.exactQuote}")`,
      exactQuote: first.exactQuote,
      startIndex: first.startIndex,
      endIndex: first.endIndex,
      rationale: `Multiple distinct schedule references ("${first.exactQuote}" and "${second.exactQuote}") appear in the request. Confirm which is the true deadline.`,
    });
    rawFindings.push({
      id: nextId(),
      dimensionId: 'timeline_deadline',
      category: 'Timeline / Deadline',
      status: 'Unclear',
      summary: `Conflicting secondary date reference ("${second.exactQuote}")`,
      exactQuote: second.exactQuote,
      startIndex: second.startIndex,
      endIndex: second.endIndex,
      rationale: `Conflicts with earlier timeline mention "${first.exactQuote}".`,
    });
  } else if (deliveryDates.length > 0) {
    const bestDate = concreteDates[0] ?? deliveryDates[0];
    rawFindings.push({
      id: nextId(),
      dimensionId: 'timeline_deadline',
      category: 'Timeline / Deadline',
      status: 'Confirmed',
      summary: `Explicit timeline target stated (${bestDate.exactQuote})`,
      exactQuote: bestDate.exactQuote,
      startIndex: bestDate.startIndex,
      endIndex: bestDate.endIndex,
      rationale: 'Concrete date or quantified duration extracted directly from request.',
    });
  }

  // Budget & Technical Stack Constraints
  const budgetConstraintMatches = collectPatternMatches(rawText, BUDGET_CONSTRAINT_PATTERNS);
  for (const bm of budgetConstraintMatches) {
    const isCurrency = /[$₹€£]|\b(?:USD|INR|EUR|GBP)\b/i.test(bm.exactQuote);
    rawFindings.push({
      id: nextId(),
      dimensionId: 'budget_constraints',
      category: 'Budget / Constraints',
      status: 'Confirmed',
      summary: isCurrency
        ? `Explicit budget stated (${bm.exactQuote})`
        : `Technical/platform constraint stated (${bm.exactQuote})`,
      exactQuote: bm.exactQuote,
      startIndex: bm.startIndex,
      endIndex: bm.endIndex,
      rationale: isCurrency
        ? 'Concrete numeric currency value cited verbatim.'
        : 'Explicit platform or technology stack constraint cited verbatim.',
    });
  }

  // =========================================================================
  // PASS 2: Deliverable, Pages, Features, Aesthetic, Content & DoD Matcher
  // =========================================================================
  const deliverableMatches = collectPatternMatches(rawText, DELIVERABLE_PATTERNS);
  if (deliverableMatches.length > 0) {
    const primary = deliverableMatches[0];
    rawFindings.push({
      id: nextId(),
      dimensionId: 'primary_deliverable',
      category: 'Primary Deliverable',
      status: 'Confirmed',
      summary: `Core deliverable identified (${primary.exactQuote})`,
      exactQuote: primary.exactQuote,
      startIndex: primary.startIndex,
      endIndex: primary.endIndex,
      rationale: 'Concrete project deliverable noun phrase matched verbatim.',
    });
  }

  const pagesMatches = collectPatternMatches(rawText, PAGES_STRUCTURE_PATTERNS);
  for (const pm of pagesMatches) {
    rawFindings.push({
      id: nextId(),
      dimensionId: 'pages_structure',
      category: 'Pages & Structure',
      status: 'Confirmed',
      summary: `Page/section structure specified`,
      exactQuote: pm.exactQuote,
      startIndex: pm.startIndex,
      endIndex: pm.endIndex,
      rationale: 'Explicit page count, named screen, or section list cited verbatim.',
    });
  }

  const featureMatches = collectPatternMatches(rawText, FEATURE_PATTERNS);
  for (const fm of featureMatches) {
    rawFindings.push({
      id: nextId(),
      dimensionId: 'core_features',
      category: 'Core Features',
      status: 'Confirmed',
      summary: `Interactive feature requested (${fm.exactQuote})`,
      exactQuote: fm.exactQuote,
      startIndex: fm.startIndex,
      endIndex: fm.endIndex,
      rationale: 'Concrete functional capability matched verbatim.',
    });
  }

  const aestheticConcreteMatches = collectPatternMatches(rawText, AESTHETIC_CONCRETE_PATTERNS);
  for (const am of aestheticConcreteMatches) {
    rawFindings.push({
      id: nextId(),
      dimensionId: 'aesthetic_direction',
      category: 'Aesthetic Direction',
      status: 'Confirmed',
      summary: `Concrete design reference/asset stated (${am.exactQuote})`,
      exactQuote: am.exactQuote,
      startIndex: am.startIndex,
      endIndex: am.endIndex,
      rationale: 'Verifiable visual asset, color code, or design system cited verbatim.',
    });
  }

  const contentMatches = collectPatternMatches(rawText, CONTENT_OWNERSHIP_PATTERNS);
  for (const cm of contentMatches) {
    rawFindings.push({
      id: nextId(),
      dimensionId: 'content_ownership',
      category: 'Content Ownership',
      status: 'Confirmed',
      summary: 'Content and asset supply responsibility stated',
      exactQuote: cm.exactQuote,
      startIndex: cm.startIndex,
      endIndex: cm.endIndex,
      rationale: 'Explicit statement about who supplies copy, design files, or brand assets.',
    });
  }

  const dodMatches = collectPatternMatches(rawText, DEFINITION_OF_DONE_PATTERNS);
  for (const dm of dodMatches) {
    rawFindings.push({
      id: nextId(),
      dimensionId: 'definition_of_done',
      category: 'Definition of Done',
      status: 'Confirmed',
      summary: `Delivery / QA requirement stated (${dm.exactQuote})`,
      exactQuote: dm.exactQuote,
      startIndex: dm.startIndex,
      endIndex: dm.endIndex,
      rationale: 'Explicit deployment, DNS, responsiveness, QA, or SEO handoff criterion cited.',
    });
  }

  // =========================================================================
  // PASS 3: Deterministic Vague Term Lexicon Scan
  // =========================================================================
  const vagueTerms: VagueTermMatch[] = [];
  for (const entry of VAGUE_LEXICON) {
    const regex = new RegExp(entry.pattern.source, entry.pattern.flags);
    let m: RegExpExecArray | null;
    while ((m = regex.exec(rawText)) !== null) {
      const term = m[0];
      const startIndex = m.index;
      const endIndex = startIndex + term.length;

      // Avoid duplicate span overlap within vagueTerms
      const alreadyCaptured = vagueTerms.some(
        (vt) => startIndex < vt.endIndex && endIndex > vt.startIndex
      );
      if (alreadyCaptured) {
        if (regex.lastIndex === m.index) regex.lastIndex++;
        continue;
      }

      vagueTerms.push({
        term,
        vagueClass: entry.vagueClass,
        reason: entry.reason,
        startIndex,
        endIndex,
      });

      const dimMeta = SCOPING_DIMENSIONS.find((d) => d.id === entry.dimensionId)!;
      rawFindings.push({
        id: nextId(),
        dimensionId: entry.dimensionId,
        category: dimMeta.label,
        status: 'Unclear',
        summary: entry.reason,
        exactQuote: term,
        startIndex,
        endIndex,
        rationale: `Flagged by Ambiguity Lexicon (${entry.vagueClass} modifier).`,
        vagueTerm: {
          term,
          vagueClass: entry.vagueClass,
          reason: entry.reason,
        },
      });

      if (regex.lastIndex === m.index) regex.lastIndex++;
    }
  }

  vagueTerms.sort((a, b) => a.startIndex - b.startIndex);

  // =========================================================================
  // PASS 4: Completeness Gap Checker + No-Quote-No-Confirmation Guardrail
  // =========================================================================
  const { verifiedFindings, guardrailEvents } = enforceNoQuoteNoConfirmation(rawText, rawFindings);

  const missingDecisions: string[] = [];
  const finalFindings: Finding[] = [...verifiedFindings];

  for (const dim of SCOPING_DIMENSIONS) {
    const hasAnyForDim = finalFindings.some(
      (f) => f.dimensionId === dim.id && (f.status === 'Confirmed' || f.status === 'Unclear')
    );
    if (!hasAnyForDim) {
      missingDecisions.push(dim.label);
      finalFindings.push({
        id: nextId(),
        dimensionId: dim.id,
        category: dim.label,
        status: 'Missing',
        summary: dim.defaultMissingSummary,
        exactQuote: null,
        startIndex: null,
        endIndex: null,
        rationale: 'No verifiable phrase found in client request; zero assumptions invented.',
      });
    }
  }

  const scoreBreakdown = calculateClarityScore(finalFindings, hasDateConflict);

  return {
    requestId,
    analyzedAt,
    rawText,
    clarityScore: scoreBreakdown.score,
    scoreBreakdown,
    findings: finalFindings,
    vagueTerms,
    missingDecisions,
    clientQuestions: buildClientQuestions(finalFindings),
    briefSections: buildBriefSections(finalFindings),
    checklist: buildChecklist(finalFindings),
    guardrailEvents,
    engineMode: 'deterministic-offline',
  };
}

/**
 * Recomputes clarity score, missingDecisions, and brief sections after a user
 * manually overrides a finding with verified offline/verbal context.
 */
export function recalculateAfterUserOverride(
  analysis: ScopingAnalysis,
  updatedFindings: Finding[]
): ScopingAnalysis {
  const hasConflict = updatedFindings.some(
    (f) => f.status === 'Unclear' && f.summary.toLowerCase().includes('conflicting')
  );
  const scoreBreakdown = calculateClarityScore(updatedFindings, hasConflict);
  const missingDecisions = SCOPING_DIMENSIONS.filter((dim) =>
    updatedFindings.filter((f) => f.dimensionId === dim.id).every((f) => f.status === 'Missing')
  ).map((d) => d.label);

  // Preserve custom user edits on brief sections while syncing overridden dimensions
  const rebuiltBrief = buildBriefSections(updatedFindings);
  const mergedBrief = rebuiltBrief.map((rebuilt) => {
    const existing = analysis.briefSections.find((b) => b.dimensionId === rebuilt.dimensionId);
    if (existing && existing.isUserEdited && existing.status === rebuilt.status) {
      return existing;
    }
    return rebuilt;
  });

  return {
    ...analysis,
    clarityScore: scoreBreakdown.score,
    scoreBreakdown,
    findings: updatedFindings,
    missingDecisions,
    briefSections: mergedBrief,
  };
}
