import type { ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  readonly children: ReactNode;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly type?: 'button' | 'submit' | 'reset';
  readonly disabled?: boolean;
  readonly fullWidth?: boolean;
  readonly title?: string;
  readonly className?: string;
  readonly ariaLabel?: string;
  readonly ariaPressed?: boolean;
  readonly onClick?: () => void;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-accent-primary)] text-[var(--color-ink-inverse)] hover:bg-[var(--color-accent-primary-hover)] border border-transparent',
  secondary:
    'bg-[var(--color-bg-surface)] text-[var(--color-ink-primary)] border border-[var(--color-border-default)] hover:bg-[var(--color-bg-muted)]',
  ghost:
    'bg-transparent text-[var(--color-ink-secondary)] border border-transparent hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-ink-primary)]',
  danger:
    'bg-[var(--color-bg-surface)] text-[var(--color-danger)] border border-[var(--color-danger-border)] hover:bg-[var(--color-danger-bg)]',
  gold:
    'bg-[var(--color-brand-gold)] text-[var(--color-brand-gold-ink)] hover:bg-[var(--color-brand-gold-hover)] border border-transparent font-semibold',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-[var(--radius-sm)]',
  md: 'h-9 px-3.5 text-sm gap-2 rounded-[var(--radius-md)]',
  lg: 'h-11 px-5 text-sm gap-2 rounded-[var(--radius-md)]',
};

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  disabled = false,
  fullWidth = false,
  title,
  className = '',
  ariaLabel,
  ariaPressed,
  onClick,
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      onClick={onClick}
      className={[
        'inline-flex items-center justify-center font-medium select-none cursor-pointer',
        'transition-[background-color,border-color,color,opacity] duration-150',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        fullWidth ? 'w-full' : '',
        className,
      ].join(' ')}
    >
      {children}
    </button>
  );
}
