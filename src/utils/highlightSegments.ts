import type { Finding } from '../types/brief';

export interface TextSegment {
  id: string;
  text: string;
  startIndex: number;
  endIndex: number;
  findings: Finding[];
  primaryStatus: 'Confirmed' | 'Unclear' | 'Plain';
}

/**
 * Sweep-line segmenter that converts immutable rawText + verbatim Finding offsets
 * into non-overlapping React text slices.
 * Handles nested/overlapping citations cleanly (e.g. "modern" [8..14] inside
 * "Build a modern website" [0..22]) with zero HTML string injection (strict XSS safety).
 */
export function buildHighlightSegments(rawText: string, findings: Finding[]): TextSegment[] {
  if (!rawText) return [];

  const citedFindings = findings.filter(
    (f) =>
      (f.status === 'Confirmed' || f.status === 'Unclear') &&
      typeof f.startIndex === 'number' &&
      typeof f.endIndex === 'number' &&
      f.startIndex >= 0 &&
      f.endIndex <= rawText.length &&
      f.startIndex < f.endIndex
  );

  if (citedFindings.length === 0) {
    return [
      {
        id: 'seg-0',
        text: rawText,
        startIndex: 0,
        endIndex: rawText.length,
        findings: [],
        primaryStatus: 'Plain',
      },
    ];
  }

  const boundarySet = new Set<number>([0, rawText.length]);
  for (const f of citedFindings) {
    boundarySet.add(f.startIndex!);
    boundarySet.add(f.endIndex!);
  }

  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < boundaries.length - 1; i++) {
    const start = boundaries[i];
    const end = boundaries[i + 1];
    if (start >= end) continue;

    const covering = citedFindings.filter(
      (f) => f.startIndex! <= start && f.endIndex! >= end
    );

    // Prioritize Unclear highlight visually when nested inside a Confirmed phrase
    // so subjective trap words like "modern" inside "Build a modern website" stand out unmistakably.
    let primaryStatus: TextSegment['primaryStatus'] = 'Plain';
    if (covering.some((f) => f.status === 'Unclear')) {
      primaryStatus = 'Unclear';
    } else if (covering.some((f) => f.status === 'Confirmed')) {
      primaryStatus = 'Confirmed';
    }

    segments.push({
      id: `seg-${start}-${end}`,
      text: rawText.slice(start, end),
      startIndex: start,
      endIndex: end,
      findings: covering,
      primaryStatus,
    });
  }

  return segments;
}
