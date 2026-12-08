import { AlertCircle } from 'lucide-react';

export interface FieldErrorProps {
  readonly message: string | null | undefined;
  readonly id?: string;
}

export function FieldError({ message, id }: FieldErrorProps) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="mt-1.5 flex items-start gap-1.5 text-xs text-[var(--color-danger)] leading-snug"
    >
      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
