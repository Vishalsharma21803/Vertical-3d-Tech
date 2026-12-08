import { describe, expect, it } from 'vitest';
import { generateProductionSummaryPdf } from '@/engine/pdfGenerator';
import { PricingService } from '@/services/pricingService';
import { buildShopifyCartRecord } from '@/services/shopifyService';
import {
  selectPricingRequestInput,
  selectSerializableConfiguration,
  useConfiguratorStore,
} from '@/store/configuratorStore';

describe('Shopify cart, Draft Order payload, and Production PDF', () => {
  it('builds complete Shopify /cart/add.js properties, Draft Order item, and multi-item PDF without truncation', async () => {
    const store = useConfiguratorStore.getState();
    store.resetDesign();
    store.setSize('8x8');
    store.setFrame('light_up_frame');
    store.setSideWalls('1_double');
    store.setHalfWalls('set2_single');
    store.setRushProduction(true);
    store.setQuantity(5);
    store.applyColorToTarget('#e4002b', 'front_valance');
    store.applyColorToTarget('#1d4ed8', 'back_peak');
    store.addTextLayer('front_peak');
    store.addTextLayer('front_valance');
    store.setDesignNotes(
      'Please match Pantone 185 C on front valance and double-check high-contrast seams across all four peaks.'
    );

    const current = useConfiguratorStore.getState();
    const config = selectSerializableConfiguration(current);
    const pricingSvc = new PricingService({ latencyMs: 0 });
    const quote = await pricingSvc.getQuote(selectPricingRequestInput(current));

    // Verify 8+ pricing line items exist (ensuring PDF handles full dynamic itemization)
    expect(quote.lineItems.length).toBeGreaterThanOrEqual(8);

    const previews = {
      front: '',
      back: '',
      left: '',
      right: '',
      printFile: '',
      uvLayout: '',
    };

    const record = buildShopifyCartRecord(config, quote, previews);

    expect(record.ajaxPayload.properties['Design ID']).toBe(config.designId);
    expect(record.ajaxPayload.properties['_Tent Size']).toBe("8' × 8'");
    expect(record.ajaxPayload.properties['_Production PDF Ref']).toBe(
      `production-summary-${config.designId}.pdf`
    );
    expect(record.ajaxPayload.properties['_Panel Colors']).toContain('Pantone 185 C');
    expect(record.draftOrderLineItem.originalUnitPrice).toBe(
      quote.unitPrice.toFixed(2)
    );

    // Verify PDF builds cleanly with all line items and wrapped notes
    const pdf = generateProductionSummaryPdf({
      configuration: config,
      quote,
      previews,
    });
    expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(2);
  });
});
