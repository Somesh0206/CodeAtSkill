import type {
  BriefSection,
  ChecklistItem,
  ClientQuestion,
  CopyTone,
  ScopingAnalysis,
} from '../types/brief';

function legacyCopy(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0;pointer-events:none';
  document.body.append(field);
  field.select();
  try {
    return document.execCommand('copy');
  } finally {
    field.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

/**
 * Safe Clipboard API wrapper with legacy textarea fallback that restores focus.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
    return legacyCopy(text);
  } catch {
    return legacyCopy(text);
  }
}

export function formatBriefAsMarkdown(
  analysis: ScopingAnalysis,
  sections: BriefSection[],
  checklist: ChecklistItem[],
  exclusions: string[] = []
): string {
  const lines: string[] = [
    '# Project Scoping Brief (BriefReady)',
    '',
    `- **Scope Clarity Score:** ${analysis.clarityScore}/100 (${analysis.scoreBreakdown.riskLevel})`,
    `- **Formula:** ${analysis.scoreBreakdown.formulaText}`,
    `- **Status Legend:** Confirmed = verbatim client evidence | To be confirmed = unresolved decision (zero assumptions)`,
    '',
    '## Original Client Request (Verbatim)',
    `> ${analysis.rawText.replace(/\n/g, '\n> ')}`,
    '',
    '## 8-Dimension Scoping Brief',
    '',
  ];

  for (const sec of sections) {
    const tag = sec.isResolved ? '[Confirmed]' : '[To be confirmed]';
    lines.push(`### ${sec.title} ${tag}`);
    lines.push(sec.content);
    lines.push('');
  }

  lines.push('## Deliverables Checklist');
  lines.push('');
  for (const item of checklist) {
    const mark = item.checked ? 'x' : ' ';
    const statusPrefix = item.status === 'Confirmed' ? '' : '(To be confirmed) ';
    lines.push(`- [${mark}] ${statusPrefix}${item.text}`);
  }

  if (exclusions.length > 0) {
    lines.push('');
    lines.push('## Explicit Out-of-Scope Exclusions');
    lines.push('');
    for (const ex of exclusions) {
      lines.push(`- ${ex}`);
    }
  }

  return lines.join('\n').trim();
}

export function formatChecklistAsMarkdown(checklist: ChecklistItem[]): string {
  const lines = ['# Deliverables Checklist (BriefReady)', ''];
  for (const item of checklist) {
    const mark = item.checked ? 'x' : ' ';
    const tag = item.status === 'Confirmed' ? '[Confirmed]' : '[To be confirmed]';
    lines.push(`- [${mark}] ${tag} ${item.text}`);
  }
  return lines.join('\n');
}

export function formatClientQuestions(
  questions: ClientQuestion[],
  tone: CopyTone
): string {
  const active = questions.filter((q) => q.included);
  if (active.length === 0) {
    return 'All scoping dimensions are confirmed — no follow-up questions required!';
  }

  if (tone === 'chat') {
    const lines = [
      'Hey! Thanks for sharing the project details. Before we lock in the quote and start building, could you quickly confirm a few details so we get it right the first time?',
      '',
      ...active.map((q, i) => `${i + 1}. ${q.text}`),
      '',
      'Once you share these, I can send over a clear timeline and deliverables plan!',
    ];
    return lines.join('\n');
  }

  // Professional Email Mode
  const lines = [
    'Subject: Quick scoping clarifications before we kick off',
    '',
    'Hi [Client Name],',
    '',
    'Thank you for reaching out about your project. To ensure our proposal, timeline, and deliverables match your exact expectations with zero guesswork, could you please confirm the following points?',
    '',
    ...active.map((q, i) => `${i + 1}. [${q.priority} Priority] ${q.text}`),
    '',
    'As soon as we have your confirmation on these items, I will finalize the project brief, deliverables checklist, and schedule for your sign-off.',
    '',
    'Best regards,',
    '[Your Name]',
  ];
  return lines.join('\n');
}

export function downloadMarkdownFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
