import { z } from 'zod';
import { VALIDATION_LIMITS } from '@/constants/validation';
import { configurationStateSchema } from './configuration.schema';
import {
  frameOptionSchema,
  halfWallOptionSchema,
  sideWallOptionSchema,
  tentSizeSchema,
} from './urlParams.schema';

export const iframeInboundMessageSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('TENT_SET_OPTIONS'),
    payload: z.object({
      size: tentSizeSchema.optional(),
      frame: frameOptionSchema.optional(),
      sideWalls: sideWallOptionSchema.optional(),
      halfWalls: halfWallOptionSchema.optional(),
      quantity: z
        .number()
        .min(VALIDATION_LIMITS.minQuantity)
        .max(VALIDATION_LIMITS.maxQuantity)
        .refine(Number.isSafeInteger, 'Quantity must be a safe integer.')
        .optional(),
      rushProduction: z.boolean().optional(),
    }),
  }),
  z.object({
    type: z.literal('TENT_LOAD_CONFIGURATION'),
    payload: z.unknown(),
  }),
]);

export const iframeSaveAndExitMessageSchema = z.object({
  type: z.literal('TENT_SAVE_AND_EXIT'),
  designId: z.string().min(3).max(40),
  size: tentSizeSchema,
  summary: z.string().min(1).max(300),
  customizedSidesCount: z.number().int().min(0).max(8),
  textCount: z.number().int().min(0).max(VALIDATION_LIMITS.maxLayers),
  imageCount: z.number().int().min(0).max(VALIDATION_LIMITS.maxLayers),
  configuration: configurationStateSchema,
  quote: z.object({
    quoteId: z.string().min(1),
    cacheKey: z.string().min(1),
    currency: z.literal('USD'),
    unitPrice: z.number().finite().nonnegative(),
    quantity: z.number().int().positive(),
    subtotal: z.number().finite().nonnegative(),
    volumeDiscountPercent: z.number().finite().min(0).max(100),
    volumeDiscountAmount: z.number().finite().nonnegative(),
    totalPrice: z.number().finite().nonnegative(),
    lineItems: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
        category: z.enum(['base', 'variant', 'customization', 'service', 'discount']),
        unitAmount: z.number().finite(),
        totalAmount: z.number().finite(),
        detail: z.string().optional(),
      })
    ),
    estimatedProductionDays: z.number().int().positive(),
    estimatedDeliveryWindow: z.string(),
    calculatedAt: z.string(),
    source: z.enum(['mock-pricing-api', 'cached']),
  }),
  shopifyPayload: z.object({
    id: z.string().min(1),
    sku: z.string().min(1),
    quantity: z.number().int().positive(),
    properties: z.object({
      'Design ID': z.string(),
      'Design Preview': z.string(),
      'Configuration Summary': z.string(),
      '_Tent Size': z.string(),
      '_Frame Kit': z.string(),
      '_Side Walls': z.string(),
      '_Half Walls': z.string(),
      '_Rush Production': z.string(),
      '_Panel Colors': z.string(),
      '_Design Text': z.string(),
      '_Uploaded Assets': z.string(),
      '_Unit Price USD': z.string(),
      '_Customization Surcharge USD': z.string(),
      '_Pricing Quote ID': z.string(),
      '_Production PDF Ref': z.string(),
      '_Configuration JSON': z.string(),
      '_Design Notes': z.string().optional(),
    }),
  }),
  previews: z.object({
    front: z.string(),
    back: z.string(),
    left: z.string(),
    right: z.string(),
    printFile: z.string(),
    uvLayout: z.string(),
  }),
});

