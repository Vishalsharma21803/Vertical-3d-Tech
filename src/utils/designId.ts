const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateDesignId(prefix = 'T'): string {
  let suffix = '';
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  for (let i = 0; i < bytes.length; i++) {
    suffix += ALPHABET[bytes[i]! % ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

export function generateLayerId(kind: 'txt' | 'img'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${kind}_${Date.now().toString(36)}_${rand}`;
}
