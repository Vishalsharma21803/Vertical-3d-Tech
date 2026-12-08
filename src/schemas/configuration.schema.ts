import { z } from 'zod';
import { ALLOWED_FONT_IDS } from '@/constants/fonts';
import { CUSTOMIZABLE_PANEL_IDS } from '@/constants/panels';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { hexColorSchema } from './layerForm.schema';
import {
  frameOptionSchema,
  halfWallOptionSchema,
  sideWallOptionSchema,
  tentSizeSchema,
} from './urlParams.schema';

const customizablePanelSchema = z.enum(
  CUSTOMIZABLE_PANEL_IDS as [string, ...string[]]
);

const baseLayerSchema = z.object({
  id: z.string().min(1).max(80),
  x: z.number().finite().min(0).max(1),
  y: z.number().finite().min(0).max(1),
  width: z.number().finite().min(0.02).max(1),
  height: z.number().finite().min(0.02).max(1),
  rotation: z.number().finite().min(-360).max(360),
  opacity: z.number().finite().min(0.1).max(1),
  targetPanel: customizablePanelSchema.optional(),
  visible: z.boolean(),
});

export const textCanvasLayerSchema = baseLayerSchema.extend({
  type: z.literal('text'),
  text: z.string().min(1).max(VALIDATION_LIMITS.maxTextLength),
  fontFamily: z.string().refine((f) => ALLOWED_FONT_IDS.includes(f)),
  fontSize: z
    .number()
    .min(VALIDATION_LIMITS.minFontSize)
    .max(VALIDATION_LIMITS.maxFontSize)
    .refine(Number.isSafeInteger, 'Font size must be a safe integer.'),
  color: hexColorSchema,
  bold: z.boolean(),
  italic: z.boolean(),
});

export const imageCanvasLayerSchema = baseLayerSchema.extend({
  type: z.literal('image'),
  name: z.string().min(1).max(180),
  src: z
    .string()
    .min(1)
    .refine(
      (val) => val.startsWith('data:image/') || val.startsWith('/'),
      'Image source must be an inline image data URL or same-origin asset path to keep canvas exports untainted.'
    ),
  naturalWidth: z.number().finite().positive(),
  naturalHeight: z.number().finite().positive(),
  mimeType: z.string().min(1),
  fileSizeBytes: z
    .number()
    .nonnegative()
    .refine(Number.isSafeInteger, 'File size must be a safe integer.'),
});

export const canvasLayerSchema = z.discriminatedUnion('type', [
  textCanvasLayerSchema,
  imageCanvasLayerSchema,
]);

export const panelColorsSchema = z.object({
  front_peak: hexColorSchema,
  back_peak: hexColorSchema,
  left_peak: hexColorSchema,
  right_peak: hexColorSchema,
  front_valance: hexColorSchema,
  back_valance: hexColorSchema,
  left_valance: hexColorSchema,
  right_valance: hexColorSchema,
  center_cap: hexColorSchema,
});

export const configurationStateSchema = z.object({
  schemaVersion: z.literal(1),
  designId: z.string().min(3).max(40),
  updatedAt: z.string().min(1),
  productId: z.string().min(1),
  size: tentSizeSchema,
  frame: frameOptionSchema,
  sideWalls: sideWallOptionSchema,
  halfWalls: halfWallOptionSchema,
  rushProduction: z.boolean(),
  quantity: z
    .number()
    .min(VALIDATION_LIMITS.minQuantity)
    .max(VALIDATION_LIMITS.maxQuantity)
    .refine(Number.isSafeInteger, 'Quantity must be a safe integer.'),
  designNotes: z.string().max(VALIDATION_LIMITS.maxDesignNotesLength),
  panelColors: panelColorsSchema,
  layers: z.array(canvasLayerSchema).max(VALIDATION_LIMITS.maxLayers),
});
