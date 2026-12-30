import type { ScopingAnalysis } from '../types/brief';

const HISTORY_KEY = 'briefready_history_v1';
const MAX_HISTORY = 20;

export interface HistoryEntry {
  id: string;
  title: string;
  savedAt: string;
  rawText: string;
  clarityScore: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  vagueTerms: string[];
}

export function loadProjectHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveToProjectHistory(
  analysis: ScopingAnalysis,
  customTitle?: string
): HistoryEntry[] {
  const trimmed = analysis.rawText.trim();
  if (!trimmed) return loadProjectHistory();

  const existing = loadProjectHistory();
  const title =
    customTitle?.trim() ||
    trimmed.split('\n')[0].slice(0, 56) + (trimmed.length > 56 ? '…' : '');

  const entry: HistoryEntry = {
    id: analysis.requestId,
    title,
    savedAt: new Date().toISOString(),
    rawText: analysis.rawText,
    clarityScore: analysis.clarityScore,
    confirmedCount: analysis.scoreBreakdown.confirmedDimensions,
    unclearCount: analysis.scoreBreakdown.unclearDimensions,
    missingCount: analysis.scoreBreakdown.missingDimensions,
    vagueTerms: analysis.vagueTerms.map((v) => v.term.toLowerCase()),
  };

  // Deduplicate identical rawText so history stays clean
  const deduped = existing.filter((item) => item.rawText.trim() !== trimmed);
  const next = [entry, ...deduped].slice(0, MAX_HISTORY);

  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const next = loadProjectHistory().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearProjectHistory(): HistoryEntry[] {
  try {
    window.localStorage.removeItem(HISTORY_KEY);
  } catch {
    // ignore
  }
  return [];
}

/**
 * Computes top recurring vague terms across saved client inquiries (Blueprint Section 7.4).
 */
export function computeRecurringVagueTerms(
  history: HistoryEntry[]
): Array<{ term: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of history) {
    for (const term of item.vagueTerms) {
      map.set(term, (map.get(term) ?? 0) + 1);
    }
  }
  return Array.from(map.entries())
    .map(([term, count]) => ({ term, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
}
