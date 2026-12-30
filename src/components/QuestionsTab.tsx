import { useState } from 'react';
import {
  MessageSquare,
  Mail,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Quote,
  GitCompareArrows,
} from 'lucide-react';
import type { ClientQuestion, CopyTone } from '../types/brief';
import { formatClientQuestions } from '../utils/clipboard';
import { CopyButton } from './CopyButton';

interface QuestionsTabProps {
  questions: ClientQuestion[];
  onToggleQuestion: (id: string) => void;
  onUpdateQuestionText: (id: string, text: string) => void;
  onMoveQuestion: (id: string, direction: 'up' | 'down') => void;
  onDeleteQuestion: (id: string) => void;
  onAddQuestion: (text: string) => void;
  onOpenRevisionDiff?: () => void;
  onNotify: (message: string, tone?: 'success' | 'info' | 'warning') => void;
}

export function QuestionsTab({
  questions,
  onToggleQuestion,
  onUpdateQuestionText,
  onMoveQuestion,
  onDeleteQuestion,
  onAddQuestion,
  onOpenRevisionDiff,
  onNotify,
}: QuestionsTabProps) {
  const [tone, setTone] = useState<CopyTone>('chat');
  const [newQuestion, setNewQuestion] = useState('');

  const includedCount = questions.filter((q) => q.included).length;
  const formattedPreview = formatClientQuestions(questions, tone);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newQuestion.trim();
    if (!clean) return;
    onAddQuestion(clean);
    setNewQuestion('');
  };

  return (
    <div className="space-y-5">
      {/* Tone-Adaptive Switcher + Primary Copy Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-white/10 dark:bg-slate-950/60">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Reply Format:
          </span>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-white/10 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setTone('chat')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                tone === 'chat'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Chat Mode</span>
            </button>
            <button
              type="button"
              onClick={() => setTone('email')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                tone === 'email'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Professional Email</span>
            </button>
          </div>
        </div>

        <CopyButton
          label={`Copy Client Questions (${tone === 'chat' ? 'Chat' : 'Email'})`}
          copiedLabel="Questions Copied"
          variant="primary"
          getText={() => formatClientQuestions(questions, tone)}
          onCopied={(ok) =>
            onNotify(
              ok
                ? `Copied ${includedCount} prioritised client questions (${tone === 'chat' ? 'Chat' : 'Email'} mode).`
                : 'Clipboard copy failed.',
              ok ? 'success' : 'warning'
            )
          }
        />
      </div>

      {/* Prioritised Questions Editor */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase dark:text-slate-400">
            Prioritised Clarification Questions ({includedCount} selected)
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Capped to top 5–7 blockers by default
          </span>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-500/10 p-4 text-xs text-emerald-800 dark:border-emerald-500/30 dark:text-emerald-300">
            No unresolved questions! All scoping dimensions are confirmed.
          </div>
        ) : (
          <ul className="space-y-2">
            {questions.map((q, index) => {
              const priorityBadge =
                q.priority === 'High'
                  ? 'border-rose-300/70 bg-rose-500/12 text-rose-800 dark:border-rose-500/35 dark:text-rose-300'
                  : q.priority === 'Medium'
                    ? 'border-amber-300/70 bg-amber-500/12 text-amber-900 dark:border-amber-500/35 dark:text-amber-300'
                    : 'border-slate-200 bg-slate-100 text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-300';

              return (
                <li
                  key={q.id}
                  className={`rounded-2xl border p-3 transition-all ${
                    q.included
                      ? 'border-slate-200/90 bg-white/90 dark:border-white/10 dark:bg-slate-900/70'
                      : 'border-slate-200/60 bg-slate-50/50 opacity-55 dark:border-white/5 dark:bg-slate-950/40'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      checked={q.included}
                      onChange={() => onToggleQuestion(q.id)}
                      aria-label={`Include question ${index + 1} in copy output`}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${priorityBadge}`}
                        >
                          {q.priority} Priority
                        </span>
                        {q.sourceQuote && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-300/60 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-900 dark:border-amber-500/30 dark:text-amber-200">
                            <Quote className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>"{q.sourceQuote}"</span>
                          </span>
                        )}
                      </div>

                      <textarea
                        value={q.text}
                        onChange={(e) => onUpdateQuestionText(q.id, e.target.value)}
                        rows={2}
                        aria-label={`Edit question ${index + 1}`}
                        className="w-full resize-none rounded-lg border border-transparent bg-transparent text-xs leading-relaxed text-slate-800 hover:border-slate-200 focus:border-indigo-400 focus:bg-slate-50/60 focus:px-2 focus:py-1 focus:outline-none dark:text-slate-200 dark:hover:border-white/15 dark:focus:bg-slate-950"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onMoveQuestion(q.id, 'up')}
                        disabled={index === 0}
                        aria-label="Move question up"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveQuestion(q.id, 'down')}
                        disabled={index === questions.length - 1}
                        aria-label="Move question down"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30 dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteQuestion(q.id)}
                        aria-label="Delete question"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            placeholder="Add a custom clarification question..."
            className="flex-1 rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none dark:border-white/15 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={!newQuestion.trim()}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-45 dark:bg-indigo-600 dark:hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add</span>
          </button>
        </form>
      </div>

      {/* Live Formatted Message Preview */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-4 text-slate-100 shadow-inner dark:border-white/10">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Live Copy Preview ({tone === 'chat' ? 'Chat Message' : 'Professional Email'})
          </span>
          <span className="font-mono text-[10px] text-emerald-400">
            Ready to paste
          </span>
        </div>
        <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
          {formattedPreview}
        </pre>
      </div>

      {/* Follow-Up Lifecycle Handoff CTA */}
      {onOpenRevisionDiff && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-indigo-50/60 px-4 py-3 dark:border-indigo-400/25 dark:bg-indigo-500/12">
          <div className="flex items-center gap-2.5 text-xs text-indigo-950 dark:text-indigo-100">
            <GitCompareArrows
              className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400"
              aria-hidden="true"
            />
            <span>
              <strong>Got your client&apos;s reply?</strong> Paste it in Revision Diff to
              auto-upgrade Missing items to Confirmed.
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenRevisionDiff}
            className="rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            Open Revision Diff →
          </button>
        </div>
      )}
    </div>
  );
}
