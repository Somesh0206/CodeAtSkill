import { useEffect, useRef, useState } from 'react';
import { Check, Copy, AlertCircle } from 'lucide-react';
import { copyTextToClipboard } from '../utils/clipboard';

interface CopyButtonProps {
  getText: () => string;
  label: string;
  copiedLabel?: string;
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
  className?: string;
  onCopied?: (ok: boolean) => void;
}

let lastAnnouncement = '';

/**
 * Accessible copy button following modern-web-guidance:
 * - Never disabled during feedback (preserves keyboard focus and retries)
 * - Icon swap + visible label + external role="status" live region
 * - Appends \u00A0 on repeated messages so VoiceOver re-announces reliably
 */
export function CopyButton({
  getText,
  label,
  copiedLabel = 'Copied',
  variant = 'secondary',
  size = 'sm',
  className = '',
  onCopied,
}: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [announcement, setAnnouncement] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    const text = getText();
    const ok = await copyTextToClipboard(text);
    setState(ok ? 'copied' : 'failed');

    let msg = ok ? `${label}: ${copiedLabel}` : `${label}: Copy failed`;
    if (msg === lastAnnouncement) msg += '\u00A0';
    lastAnnouncement = msg;
    setAnnouncement(msg);
    onCopied?.(ok);

    timerRef.current = window.setTimeout(() => {
      setState('idle');
      setAnnouncement('');
    }, 2200);
  };

  const baseStyles =
    'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 cursor-pointer min-h-[32px]';

  const sizeStyles = size === 'md' ? 'px-3.5 py-2 text-sm' : 'px-2.5 py-1.5 text-xs';

  const variantStyles =
    state === 'copied'
      ? 'bg-emerald-600 text-white border border-emerald-700 hover:bg-emerald-700'
      : state === 'failed'
        ? 'bg-rose-600 text-white border border-rose-700 hover:bg-rose-700'
        : variant === 'primary'
          ? 'bg-indigo-600 text-white border border-indigo-700 hover:bg-indigo-700 shadow-xs'
          : variant === 'ghost'
            ? 'bg-transparent text-slate-700 border border-transparent hover:bg-slate-100'
            : 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 shadow-2xs';

  return (
    <span className="inline-flex items-center">
      <button
        type="button"
        onClick={handleClick}
        data-copied={state === 'copied' ? '' : undefined}
        data-failed={state === 'failed' ? '' : undefined}
        className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`}
      >
        {state === 'copied' ? (
          <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : state === 'failed' ? (
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{state === 'copied' ? copiedLabel : state === 'failed' ? 'Copy failed' : label}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </span>
  );
}
