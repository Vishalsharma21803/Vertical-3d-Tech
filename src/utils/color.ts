import { PANTONE_LIBRARY } from '@/constants/pantone';
import type { PantoneMatch } from '@/types/configuration';

const HEX_6_RE = /^#?([0-9a-f]{6})$/i;
const HEX_3_RE = /^#?([0-9a-f]{3})$/i;

export function normalizeHexColor(input: string): string | null {
  const trimmed = input.trim();
  const match6 = HEX_6_RE.exec(trimmed);
  if (match6?.[1]) {
    return `#${match6[1].toLowerCase()}`;
  }
  const match3 = HEX_3_RE.exec(trimmed);
  if (match3?.[1]) {
    const [r, g, b] = match3[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return null;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHexColor(hex);
  if (!normalized) return null;
  const intVal = Number.parseInt(normalized.slice(1), 16);
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
}

/**
 * Finds the closest Pantone Coated match using weighted perceptual RGB distance.
 */
export function findNearestPantone(hex: string): PantoneMatch {
  const rgb = hexToRgb(hex);
  if (!rgb) {
    return {
      code: '143 C',
      name: 'Pantone 143 C',
      hex: '#f1b241',
      distance: 0,
    };
  }

  let best = PANTONE_LIBRARY[0]!;
  let bestDist = Number.POSITIVE_INFINITY;

  for (const entry of PANTONE_LIBRARY) {
    const target = hexToRgb(entry.hex);
    if (!target) continue;
    const rMean = (rgb.r + target.r) / 2;
    const dr = rgb.r - target.r;
    const dg = rgb.g - target.g;
    const db = rgb.b - target.b;
    // Redmean perceptual color distance
    const dist = Math.sqrt(
      (2 + rMean / 256) * dr * dr +
        4 * dg * dg +
        (2 + (255 - rMean) / 256) * db * db
    );
    if (dist < bestDist) {
      bestDist = dist;
      best = entry;
    }
  }

  return {
    code: best.code,
    name: best.name,
    hex: best.hex,
    distance: Math.round(bestDist),
  };
}

/**
 * Resolves either a Hex code (e.g., "#e4002b", "18181b") or a Pantone code (e.g., "185 C", "Pantone 286 C", "black 6 c").
 */
export function resolvePantoneOrHex(
  rawInput: string
): { readonly hex: string; readonly pantone: PantoneMatch; readonly matchedBy: 'hex' | 'pantone' } | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Explicit leading '#' is always treated as hex
  if (trimmed.startsWith('#')) {
    const directHex = normalizeHexColor(trimmed);
    if (!directHex) return null;
    return {
      hex: directHex,
      pantone: findNearestPantone(directHex),
      matchedBy: 'hex',
    };
  }

  // Otherwise check exact Pantone Coated library first so codes like "185" resolve to Pantone 185 C (not #118855)
  const normalizedQuery = trimmed
    .toLowerCase()
    .replace(/^pantone\s+/i, '')
    .replace(/^pms\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const exactMatch = PANTONE_LIBRARY.find((entry) => {
    const codeLower = entry.code.toLowerCase();
    const codeNoC = codeLower.replace(/\s+c$/, '');
    return codeLower === normalizedQuery || codeNoC === normalizedQuery;
  });

  if (exactMatch) {
    return {
      hex: exactMatch.hex,
      pantone: {
        code: exactMatch.code,
        name: exactMatch.name,
        hex: exactMatch.hex,
        distance: 0,
      },
      matchedBy: 'pantone',
    };
  }

  // Fallback to bare hex (e.g. "e4002b" without '#')
  const bareHex = normalizeHexColor(trimmed);
  if (bareHex) {
    return {
      hex: bareHex,
      pantone: findNearestPantone(bareHex),
      matchedBy: 'hex',
    };
  }

  return null;
}

export function isLightColor(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.65;
}
