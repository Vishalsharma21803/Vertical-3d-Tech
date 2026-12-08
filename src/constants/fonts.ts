export interface FontOption {
  readonly id: string;
  readonly family: string;
  readonly label: string;
  readonly categoryLabel: string;
}

export const STUDIO_FONTS: readonly FontOption[] = [
  { id: 'Outfit', family: "'Outfit', sans-serif", label: 'Outfit (Geometric)', categoryLabel: 'Geometric' },
  { id: 'Inter', family: "'Inter', sans-serif", label: 'Inter (Sans-serif)', categoryLabel: 'Sans-serif' },
  { id: 'Montserrat', family: "'Montserrat', sans-serif", label: 'Montserrat (Modern Sans)', categoryLabel: 'Modern Sans' },
  { id: 'Playfair Display', family: "'Playfair Display', serif", label: 'Playfair Display (Elegant Serif)', categoryLabel: 'Serif' },
  { id: 'Oswald', family: "'Oswald', sans-serif", label: 'Oswald (Condensed)', categoryLabel: 'Condensed' },
  { id: 'Lobster', family: "'Lobster', cursive", label: 'Lobster (Playful Script)', categoryLabel: 'Script' },
  { id: 'Pacifico', family: "'Pacifico', cursive", label: 'Pacifico (Fun Brush)', categoryLabel: 'Brush' },
  { id: 'Anton', family: "'Anton', sans-serif", label: 'Anton (Bold Poster)', categoryLabel: 'Poster' },
  { id: 'Bebas Neue', family: "'Bebas Neue', sans-serif", label: 'Bebas Neue (Clean Caps)', categoryLabel: 'Display' },
  { id: 'Great Vibes', family: "'Great Vibes', cursive", label: 'Great Vibes (Calligraphy)', categoryLabel: 'Calligraphy' },
  { id: 'Cinzel', family: "'Cinzel', serif", label: 'Cinzel (Classical Roman)', categoryLabel: 'Roman' },
  { id: 'Impact', family: "Impact, 'Arial Black', sans-serif", label: 'Impact (Heavy Block)', categoryLabel: 'Block' },
  { id: 'Arial', family: 'Arial, Helvetica, sans-serif', label: 'Arial (Standard)', categoryLabel: 'Standard' },
  { id: 'Courier', family: "'Courier New', Courier, monospace", label: 'Courier (Monospace)', categoryLabel: 'Monospace' },
  { id: 'Georgia', family: 'Georgia, serif', label: 'Georgia (Serif)', categoryLabel: 'Serif' },
] as const;

export const ALLOWED_FONT_IDS: readonly string[] = STUDIO_FONTS.map((f) => f.id);
export const DEFAULT_FONT_ID = 'Outfit';

export function getFontCssFamily(fontId: string): string {
  const found = STUDIO_FONTS.find((f) => f.id === fontId);
  return found ? found.family : STUDIO_FONTS[0]!.family;
}
