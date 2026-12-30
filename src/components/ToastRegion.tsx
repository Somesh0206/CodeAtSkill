import { useEffect, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning';
}

interface ToastRegionProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (toasts.length === 0 || paused) return;
    const latest = toasts[toasts.length - 1];
    const timer = window.setTimeout(() => {
      onDismiss(latest.id);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toasts, paused, onDismiss]);

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="no-print fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="sr-only" aria-live="polite">
        {toasts.length > 0 ? toasts[toasts.length - 1].text : ''}
      </div>
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'border-emerald-200 bg-emerald-950 text-emerald-50'
            : toast.tone === 'warning'
              ? 'border-amber-300 bg-amber-950 text-amber-50'
              : 'border-slate-700 bg-slate-900 text-slate-50';

        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : Info;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-lg ${toneClasses}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
