export const VALIDATION_LIMITS = {
  minQuantity: 1,
  maxQuantity: 100,
  minFontSize: 10,
  maxFontSize: 100,
  defaultFontSize: 36,
  maxTextLength: 120,
  maxDesignNotesLength: 500,
  maxLayers: 40,
  maxImageSizeBytes: 10 * 1024 * 1024, // 10 MB matching reference
  maxHistoryEntries: 50,
  minLayerScale: 0.04,
  maxLayerScale: 0.92,
} as const;

export const ACCEPTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/svg+xml',
  'image/webp',
] as const;

export const ACCEPTED_IMAGE_EXTENSIONS = '.png,.jpg,.jpeg,.svg,.webp';
