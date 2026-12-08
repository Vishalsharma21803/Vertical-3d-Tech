/**
 * Strict safe-integer parsing for untrusted URL / API / form inputs.
 * Always validates with Number.isSafeInteger() and explicit [min, max] bounds.
 */
export function parseSafeBoundedInteger(
  raw: unknown,
  min: number,
  max: number
): { readonly ok: true; readonly value: number } | { readonly ok: false; readonly reason: string } {
  if (typeof raw === 'number') {
    if (!Number.isSafeInteger(raw)) {
      return { ok: false, reason: 'Value must be a safe integer.' };
    }
    if (raw < min || raw > max) {
      return { ok: false, reason: `Value must be between ${min} and ${max}.` };
    }
    return { ok: true, value: raw };
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^-?\d+$/.test(trimmed)) {
      return { ok: false, reason: 'Value must be a whole number.' };
    }
    const parsed = Number(trimmed);
    if (!Number.isSafeInteger(parsed)) {
      return { ok: false, reason: 'Integer exceeds safe numeric bounds.' };
    }
    if (parsed < min || parsed > max) {
      return { ok: false, reason: `Value must be between ${min} and ${max}.` };
    }
    return { ok: true, value: parsed };
  }

  return { ok: false, reason: 'Value must be a valid integer.' };
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
