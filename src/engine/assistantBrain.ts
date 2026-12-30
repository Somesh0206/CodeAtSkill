import { DEMO_SCENARIOS } from '../data/demoRequests';
import { SCOPING_DIMENSIONS } from './lexicon';
import type { CopyTone, ScopingAnalysis, ScopingDimensionId } from '../types/brief';
import type { ThemeMode } from '../hooks/useTheme';

export type AssistantAction =
  | { type: 'SET_THEME'; theme: ThemeMode }
  | { type: 'TOGGLE_THEME' }
  | { type: 'LOAD_DEMO'; demoId: string }
  | { type: 'ANALYZE_TEXT'; text: string }
  | { type: 'SWITCH_TAB'; tab: 'findings' | 'brief' | 'questions' }
  | { type: 'COPY_QUESTIONS'; tone: CopyTone }
  | { type: 'COPY_BRIEF' }
  | { type: 'COPY_CHECKLIST' }
  | { type: 'OPEN_AUDIT' }
  | { type: 'OVERRIDE_DIMENSION'; dimensionId: ScopingDimensionId; note: string };

export interface AssistantReply {
  text: string;
  spokenText: string;
  action?: AssistantAction;
  actionBadge?: string;
}

const DIMENSION_KEYWORDS: Array<{ id: ScopingDimensionId; pattern: RegExp }> = [
  { id: 'budget_constraints', pattern: /\b(budget|price|cost|tech stack|stack|react|wordpress|shopify|money|\$|₹|€)\b/i },
  { id: 'timeline_deadline', pattern: /\b(timeline|deadline|launch date|date|due|week|month|friday|monday)\b/i },
  { id: 'pages_structure', pattern: /\b(pages?|screens?|sections?|sitemap|navigation|structure)\b/i },
  { id: 'core_features', pattern: /\b(features?|functionality|login|payment|form|cms|dashboard|booking)\b/i },
  { id: 'aesthetic_direction', pattern: /\b(design|aesthetic|style|colors?|brand|figma|look|theme)\b/i },
  { id: 'content_ownership', pattern: /\b(content|copy|copywriting|logos?|photos?|images?|assets?)\b/i },
  { id: 'definition_of_done', pattern: /\b(done|hosting|deploy|deployment|vercel|dns|seo|qa|handoff)\b/i },
  { id: 'primary_deliverable', pattern: /\b(deliverable|website|app|mobile app|landing page|product)\b/i },
];

/**
 * Local-first Siri / Google Assistant command & scoping Q&A brain.
 * Strictly grounded in the active ScopingAnalysis — never fabricates unquoted scope.
 */
export function processAssistantQuery(
  rawInput: string,
  analysis: ScopingAnalysis | null,
  currentTheme: ThemeMode
): AssistantReply {
  const input = rawInput.trim();
  const lower = input.toLowerCase();

  if (!input) {
    return {
      text: 'Ask me what is missing, read your client questions aloud, switch to dark mode, or dictate a new client request.',
      spokenText: 'How can I help scope this request?',
    };
  }

  // 1. Theme commands
  if (/\b(dark mode|dark theme|go dark|night mode|enable dark)\b/i.test(lower)) {
    return {
      text: 'Switched BriefReady to Dark Mode.',
      spokenText: 'Dark mode enabled.',
      action: { type: 'SET_THEME', theme: 'dark' },
      actionBadge: 'Theme → Dark Mode',
    };
  }
  if (/\b(light mode|light theme|go light|day mode|enable light)\b/i.test(lower)) {
    return {
      text: 'Switched BriefReady to Light Mode.',
      spokenText: 'Light mode enabled.',
      action: { type: 'SET_THEME', theme: 'light' },
      actionBadge: 'Theme → Light Mode',
    };
  }
  if (/\b(toggle theme|switch theme|change theme)\b/i.test(lower)) {
    const next = currentTheme === 'dark' ? 'light' : 'dark';
    return {
      text: `Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode.`,
      spokenText: `Switched to ${next} mode.`,
      action: { type: 'TOGGLE_THEME' },
      actionBadge: `Theme → ${next === 'dark' ? 'Dark' : 'Light'}`,
    };
  }

  // 2. Demo scenario commands
  if (/\b(mobile app|yoga|partial)\b/i.test(lower) && /\b(load|switch|open|demo|try|show)\b/i.test(lower)) {
    return {
      text: 'Loaded the "Partial Mobile App" scenario so you can inspect mixed scope and vague modifiers.',
      spokenText: 'Loaded the partial mobile app demo.',
      action: { type: 'LOAD_DEMO', demoId: DEMO_SCENARIOS[1].id },
      actionBadge: 'Demo → Partial Mobile App',
    };
  }
  if (/\b(detailed|landing page|saas|high clarity)\b/i.test(lower) && /\b(load|switch|open|demo|try|show)\b/i.test(lower)) {
    return {
      text: 'Loaded the "Detailed Landing Page" scenario — notice how the Scope Clarity Score climbs when requirements cite concrete assets and deadlines.',
      spokenText: 'Loaded the detailed landing page demo.',
      action: { type: 'LOAD_DEMO', demoId: DEMO_SCENARIOS[2].id },
      actionBadge: 'Demo → Detailed Landing Page',
    };
  }
  if (/\b(vague|benchmark|modern website)\b/i.test(lower) && /\b(load|switch|open|demo|try|show)\b/i.test(lower)) {
    return {
      text: 'Loaded the benchmark 5-word prompt: "Build a modern website quickly."',
      spokenText: 'Loaded the vague website benchmark.',
      action: { type: 'LOAD_DEMO', demoId: DEMO_SCENARIOS[0].id },
      actionBadge: 'Demo → Vague Website',
    };
  }

  // 3. Explicit Dictation / Analyze new request command
  const analyzePrefix = input.match(/^(?:analyze|analyse|scope|client says|new request)\s*[:,-]?\s+(.+)/i);
  if (analyzePrefix && analyzePrefix[1].trim().length >= 6) {
    const newText = analyzePrefix[1].trim();
    return {
      text: `Analysing your request locally with zero silent assumptions: "${newText}"`,
      spokenText: 'Analysing the new client request now.',
      action: { type: 'ANALYZE_TEXT', text: newText },
      actionBadge: 'Analysed New Request',
    };
  }

  // 4. Audit / Guardrail modal command
  if (/\b(audit|json|guardrail|hallucination)\b/i.test(lower)) {
    return {
      text: 'Opened the Auditable JSON & Anti-Hallucination Guardrail panel. You can run the live Hallucination Rejection Test inside.',
      spokenText: 'Opening the audit JSON and anti-hallucination guardrail panel.',
      action: { type: 'OPEN_AUDIT' },
      actionBadge: 'Opened Audit & Guardrails',
    };
  }

  // 5. Copy commands
  if (/\bcopy\b/i.test(lower) && /\b(email)\b/i.test(lower)) {
    return {
      text: 'Copied your prioritised client questions formatted as a Professional Email.',
      spokenText: 'Copied the professional email questions to your clipboard.',
      action: { type: 'COPY_QUESTIONS', tone: 'email' },
      actionBadge: 'Copied Email Questions',
    };
  }
  if (/\bcopy\b/i.test(lower) && /\b(question|questions|chat|reply)\b/i.test(lower)) {
    return {
      text: 'Copied your prioritised client questions formatted for Chat (WhatsApp / Slack).',
      spokenText: 'Copied the chat clarification questions to your clipboard.',
      action: { type: 'COPY_QUESTIONS', tone: 'chat' },
      actionBadge: 'Copied Chat Questions',
    };
  }
  if (/\bcopy\b/i.test(lower) && /\b(checklist|deliverables)\b/i.test(lower)) {
    return {
      text: 'Copied the Markdown Deliverables Checklist to your clipboard.',
      spokenText: 'Deliverables checklist copied.',
      action: { type: 'COPY_CHECKLIST' },
      actionBadge: 'Copied Checklist',
    };
  }
  if (/\bcopy\b/i.test(lower) && /\b(brief|summary)\b/i.test(lower)) {
    return {
      text: 'Copied the full editable Project Brief (preserving all Confirmed and To be confirmed labels).',
      spokenText: 'Project brief copied to clipboard.',
      action: { type: 'COPY_BRIEF' },
      actionBadge: 'Copied Brief',
    };
  }

  // 6. Offline confirmation command ("Confirm budget is $3000", "Confirm pages are Home, About, Contact")
  const confirmMatch = input.match(/^confirm\s+(.+)/i);
  if (confirmMatch && analysis) {
    const rest = confirmMatch[1].trim();
    const matchedDim = DIMENSION_KEYWORDS.find((d) => d.pattern.test(rest));
    if (matchedDim) {
      const meta = SCOPING_DIMENSIONS.find((d) => d.id === matchedDim.id)!;
      return {
        text: `Recorded your offline verbal confirmation for **${meta.label}**: "${rest}". Your Scope Clarity Score has been recalculated.`,
        spokenText: `Confirmed ${meta.label} from your offline note and updated the clarity score.`,
        action: { type: 'OVERRIDE_DIMENSION', dimensionId: matchedDim.id, note: rest },
        actionBadge: `Confirmed → ${meta.shortLabel}`,
      };
    }
  }

  // 7. Workspace tab navigation
  if (/\b(open|show|go to)\b/i.test(lower) && /\b(brief|checklist)\b/i.test(lower)) {
    return {
      text: 'Switched to the Editable Brief & Deliverables Checklist tab.',
      spokenText: 'Showing the editable brief and deliverables checklist.',
      action: { type: 'SWITCH_TAB', tab: 'brief' },
      actionBadge: 'Tab → Brief & Checklist',
    };
  }

  // Guard if no request is loaded yet
  if (!analysis || !analysis.rawText.trim()) {
    return {
      text: 'No client request is analysed yet. Say "Load vague website demo" or dictate one by starting with "Analyze: ...".',
      spokenText: 'No client request is analysed yet. You can load a demo or dictate a request.',
    };
  }

  // 8. Explain Scope Clarity Score
  if (/\b(score|clarity|formula|risk|rating|how clear)\b/i.test(lower)) {
    const b = analysis.scoreBreakdown;
    return {
      text: `Current Scope Clarity Score is **${b.score}/100** (${b.riskLevel}).\nFormula: ${b.formulaText}.`,
      spokenText: `Your scope clarity score is ${b.score} out of 100, rated ${b.riskLevel}. ${b.confirmedDimensions} of ${b.totalDimensions} dimensions are confirmed, ${b.unclearDimensions} are unclear, and ${b.missingDimensions} are missing.`,
    };
  }

  // 9. Read / list prioritised client questions
  if (/\b(question|questions|ask the client|what should i ask|clarify|reply)\b/i.test(lower)) {
    const active = analysis.clientQuestions.filter((q) => q.included);
    if (active.length === 0) {
      return {
        text: 'All scoping dimensions are confirmed — you do not need any follow-up questions!',
        spokenText: 'All scoping dimensions are confirmed. No follow-up questions are needed.',
        action: { type: 'SWITCH_TAB', tab: 'questions' },
      };
    }
    const topList = active
      .slice(0, 4)
      .map((q, i) => `${i + 1}. [${q.priority}] ${q.text}`)
      .join('\n');
    const spokenList = active
      .slice(0, 3)
      .map((q, i) => `Question ${i + 1}: ${q.text}`)
      .join(' ');
    return {
      text: `Here are your top prioritised client questions (${active.length} total):\n${topList}`,
      spokenText: `You have ${active.length} prioritised questions. ${spokenList}`,
      action: { type: 'SWITCH_TAB', tab: 'questions' },
      actionBadge: `Showing ${active.length} Questions`,
    };
  }

  // 10. Vague / ambiguous words check
  if (/\b(vague|ambiguous|trap|subjective|unclear|red flag)\b/i.test(lower)) {
    if (analysis.vagueTerms.length === 0) {
      return {
        text: 'No subjective trap modifiers were flagged in the current client message.',
        spokenText: 'Zero vague or subjective terms were detected in this request.',
        action: { type: 'SWITCH_TAB', tab: 'findings' },
      };
    }
    const list = analysis.vagueTerms
      .map((v) => `"${v.term}" (${v.vagueClass})`)
      .join(', ');
    return {
      text: `Flagged ${analysis.vagueTerms.length} subjective modifier(s): ${list}. Click any amber highlight on the left to inspect its exact offset.`,
      spokenText: `I flagged ${analysis.vagueTerms.length} vague terms: ${analysis.vagueTerms.map((v) => v.term).join(', ')}. Each one needs explicit clarification before quoting.`,
      action: { type: 'SWITCH_TAB', tab: 'findings' },
      actionBadge: `${analysis.vagueTerms.length} Vague Terms`,
    };
  }

  // 11. What's missing?
  if (/\b(missing|gap|gaps|to be confirmed|unresolved|left out)\b/i.test(lower)) {
    if (analysis.missingDecisions.length === 0) {
      return {
        text: 'Zero completely missing dimensions! Check any Unclear items to lock final scope.',
        spokenText: 'None of the 8 core scoping dimensions are completely missing.',
      };
    }
    const list = analysis.missingDecisions.join(', ');
    return {
      text: `${analysis.missingDecisions.length} mandatory dimension(s) are completely missing and locked as "To be confirmed": ${list}.`,
      spokenText: `${analysis.missingDecisions.length} scoping dimensions are missing: ${list}.`,
      action: { type: 'SWITCH_TAB', tab: 'findings' },
      actionBadge: `${analysis.missingDecisions.length} Missing`,
    };
  }

  // 12. Confirmed facts / Summary
  if (/\b(confirm|confirmed|summary|summarize|overview|status|what do we know)\b/i.test(lower)) {
    const confirmed = analysis.findings.filter((f) => f.status === 'Confirmed');
    const quotes = confirmed
      .slice(0, 4)
      .map((f) => `${f.category}: "${f.exactQuote ?? f.summary}"`)
      .join('; ');
    return {
      text: `Score: ${analysis.clarityScore}/100 (${analysis.scoreBreakdown.riskLevel}).\nConfirmed evidence (${confirmed.length}): ${quotes || 'None yet'}.\nMissing dimensions (${analysis.missingDecisions.length}): ${analysis.missingDecisions.join(', ') || 'None'}.`,
      spokenText: `Your clarity score is ${analysis.clarityScore} out of 100. We have ${confirmed.length} confirmed evidence items, ${analysis.vagueTerms.length} vague terms, and ${analysis.missingDecisions.length} missing decisions.`,
    };
  }

  // Default helpful grounded response
  return {
    text: `I only report verified facts from your pasted request (Clarity Score: ${analysis.clarityScore}/100). Try asking: "What's missing?", "Read client questions", "Explain clarity score", "Switch to dark mode", or "Confirm budget is $2,500".`,
    spokenText: `Try asking what is missing, read the client questions, explain the clarity score, or say analyze followed by a new request.`,
  };
}
