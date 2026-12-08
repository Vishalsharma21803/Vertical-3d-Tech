import { z } from 'zod';
import { ALLOWED_FONT_IDS } from '@/constants/fonts';
import {
  ACCEPTED_IMAGE_MIME_TYPES,
  VALIDATION_LIMITS,
} from '@/constants/validation';
import { normalizeHexColor, resolvePantoneOrHex } from '@/utils/color';

export const hexColorSchema = z
  .string()
  .trim()
  .refine((val) => normalizeHexColor(val) !== null, {
    message: 'Enter a valid 3- or 6-digit hex color (e.g. #f1b241).',
  })
  .transform((val) => normalizeHexColor(val)!);

export const pantoneOrHexInputSchema = z
  .string()
  .trim()
  .min(1, 'Enter a Pantone code (e.g. 185 C) or Hex value (e.g. #e4002b).')
  .refine((val) => resolvePantoneOrHex(val) !== null, {
    message:
      'Color not recognized. Try a Hex code (#e4002b) or Coated Pantone (e.g. 185 C, 286 C, 143 C, Black 6 C).',
  });

export const textLayerFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Text cannot be empty.')
    .max(
      VALIDATION_LIMITS.maxTextLength,
      `Keep text under ${VALIDATION_LIMITS.maxTextLength} characters.`
    ),
  fontFamily: z.string().refine((val) => ALLOWED_FONT_IDS.includes(val), {
    message: 'Selected font is not supported.',
  }),
  fontSize: z
    .number()
    .min(
      VALIDATION_LIMITS.minFontSize,
      `Minimum font size is ${VALIDATION_LIMITS.minFontSize}px.`
    )
    .max(
      VALIDATION_LIMITS.maxFontSize,
      `Maximum font size is ${VALIDATION_LIMITS.maxFontSize}px.`
    )
    .refine(Number.isSafeInteger, 'Font size must be a whole number.'),
  color: hexColorSchema,
  bold: z.boolean(),
  italic: z.boolean(),
});

export const imageUploadSchema = z.object({
  name: z.string().min(1, 'File name is missing.').max(180, 'File name is too long.'),
  type: z.string().refine(
    (val) =>
      (ACCEPTED_IMAGE_MIME_TYPES as readonly string[]).includes(val),
    {
      message: 'Unsupported file type. Upload PNG, JPG, SVG, or WebP artwork.',
    }
  ),
  size: z
    .number()
    .positive('Uploaded file appears empty.')
    .max(
      VALIDATION_LIMITS.maxImageSizeBytes,
      'File exceeds the 10 MB artwork upload limit.'
    )
    .refine(Number.isSafeInteger, 'Invalid file size.'),
});

export const quantityFormSchema = z
  .number()
  .min(VALIDATION_LIMITS.minQuantity, 'Minimum quantity is 1.')
  .max(
    VALIDATION_LIMITS.maxQuantity,
    `For orders above ${VALIDATION_LIMITS.maxQuantity} units, request a custom bulk quote.`
  )
  .refine(Number.isSafeInteger, 'Quantity must be a whole number.');

export const designNotesSchema = z
  .string()
  .max(
    VALIDATION_LIMITS.maxDesignNotesLength,
    `Design notes must be ${VALIDATION_LIMITS.maxDesignNotesLength} characters or fewer.`
  );
