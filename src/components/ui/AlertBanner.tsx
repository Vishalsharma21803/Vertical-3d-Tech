import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export type AlertTone = 'info' | 'warning' | 'error' | 'success';

export interface AlertBannerProps {
  readonly tone: AlertTone;
  readonly message: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
  readonly onDismiss?: () => void;
  readonly className?: string;
}

const TONE_STYLES: Record<AlertTone, string> = {
  info: 'bg-[var(--color-bg-surface)] border-[var(--color-border-default)] text-[var(--color-ink-primary)]',
  warning:
    'bg-[var(--color-warning-bg)] border-[var(--color-warning-border)] text-[var(--color-warning)]',
  error:
    'bg-[var(--color-danger-bg)] border-[var(--color-danger-border)] text-[var(--color-danger)]',
  success:
    'bg-[var(--color-success-bg)] border-[var(--color-success-border)] text-[var(--color-success)]',
};

export function AlertBanner({
  tone,
  message,
  actionLabel,
  onAction,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const Icon =
    tone === 'error'
      ? AlertCircle
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'success'
          ? CheckCircle2
          : Info;

  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={[
        'flex items-center gap-2.5 px-3 py-2 text-xs rounded-[var(--radius-md)] border',
        TONE_STYLES[tone],
        className,
      ].join(' ')}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 leading-snug font-medium">{message}</span>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="px-2 py-1 rounded-[var(--radius-sm)] font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer shrink-0"
        >
          {actionLabel}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="p-0.5 rounded-[var(--radius-sm)] hover:opacity-75 cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}
