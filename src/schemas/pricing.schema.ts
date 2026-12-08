import { z } from 'zod';
import { ALL_PANEL_IDS } from '@/constants/panels';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { areHalfWallsCompatible } from '@/utils/canonicalize';
import {
  frameOptionSchema,
  halfWallOptionSchema,
  sideWallOptionSchema,
  tentSizeSchema,
} from './urlParams.schema';

const panelIdSchema = z.enum(ALL_PANEL_IDS as [string, ...string[]]);

export const pricingRequestSchema = z
  .object({
    productId: z.string().trim().min(1, 'Product ID is required.'),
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
    customizedPanels: z.array(panelIdSchema).max(ALL_PANEL_IDS.length),
    customColorCount: z
      .number()
      .min(1)
      .max(ALL_PANEL_IDS.length)
      .refine(Number.isSafeInteger, 'Color count must be a safe integer.'),
    textLayerCount: z
      .number()
      .min(0)
      .max(VALIDATION_LIMITS.maxLayers)
      .refine(Number.isSafeInteger, 'Text layer count must be a safe integer.'),
    imageLayerCount: z
      .number()
      .min(0)
      .max(VALIDATION_LIMITS.maxLayers)
      .refine(Number.isSafeInteger, 'Image layer count must be a safe integer.'),
  })
  .refine(
    (data) =>
      areHalfWallsCompatible(data.sideWalls) || data.halfWalls === 'none',
    {
      message: 'Half walls cannot be ordered together with 3 full side walls.',
      path: ['halfWalls'],
    }
  );
